// ZamuVault Store update helper.
//
// Runs inside the ZamuVault MSIX package (it inherits the package identity from the app that starts
// it) and talks to the Microsoft Store through Windows.Services.Store. It never downloads anything
// from anywhere else: the Store delivers the signed package and Windows installs it.
//
// Built at packaging time with the .NET Framework 4 compiler that ships with Windows (no extra
// runtime on the user's PC). Output is one JSON object per line on stdout.
//
//   ZamuVault.StoreUpdate.exe check
//   ZamuVault.StoreUpdate.exe install <hwnd>
//   ZamuVault.StoreUpdate.exe startup-get
//   ZamuVault.StoreUpdate.exe startup-set on|off
//   ZamuVault.StoreUpdate.exe shortcut get|create|remove   (ZamuVault.lnk on the desktop)
//   ZamuVault.StoreUpdate.exe              (no arguments: started by Windows at sign-in through the
//                                           package's startup task; opens ZamuVault in the tray)
using System;
using System.Diagnostics;
using System.IO;
using System.Collections.Generic;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using Windows.ApplicationModel;
using Windows.Foundation;
using Windows.Services.Store;

[ComImport]
[Guid("3E68D4BD-7135-4D10-8018-9FB6D9F33FA1")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IInitializeWithWindow
{
    void Initialize(IntPtr hwnd);
}

// The Windows shell link object and the start of its IShellLinkW interface (methods in vtable order;
// only SetIDList and SetDescription are used).
[ComImport]
[Guid("00021401-0000-0000-C000-000000000046")]
class ShellLinkObject
{
}

[ComImport]
[Guid("000214F9-0000-0000-C000-000000000046")]
[InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IShellLinkW
{
    void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder file, int size, IntPtr findData, uint flags);
    void GetIDList(out IntPtr idList);
    void SetIDList(IntPtr idList);
    void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder name, int size);
    void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string name);
}

static class Program
{
    static readonly object Gate = new object();
    // Must match the TaskId of the windows.startupTask extension in AppxManifest.xml.
    const string StartupTaskId = "ZamuVaultStartup";

    static int Main(string[] args)
    {
        Console.OutputEncoding = new UTF8Encoding(false);
        try
        {
            if (args.Length == 0) return LaunchInTray();
            string command = args[0];
            if (command == "startup-get") return StartupGet();
            if (command == "startup-set") return StartupSet(args.Length > 1 && args[1] == "on");
            if (command == "shortcut") return Shortcut(args.Length > 1 ? args[1] : "get");
            if (command == "check") return Check();
            if (command == "install") return Install(args.Length > 1 ? args[1] : "0");
            if (command == "relaunch") return Relaunch();
            if (command == "identity")
            {
                var id = Windows.ApplicationModel.Package.Current.Id;
                Emit("{\"type\":\"identity\",\"family\":" + Json(id.FamilyName) + "}");
                return 0;
            }
            Emit("{\"type\":\"error\",\"code\":\"usage\"}");
            return 2;
        }
        catch (Exception error)
        {
            Emit("{\"type\":\"error\",\"code\":\"exception\",\"hresult\":" +
                 error.HResult.ToString(CultureInfo.InvariantCulture) + ",\"message\":" + Json(error.Message) + "}");
            return 1;
        }
    }

    static int Check()
    {
        StoreContext context = StoreContext.GetDefault();
        IReadOnlyList<StorePackageUpdate> updates = Await(context.GetAppAndOptionalStorePackageUpdatesAsync());
        string version = "";
        bool mandatory = false;
        foreach (StorePackageUpdate update in updates)
        {
            if (update.Mandatory) mandatory = true;
            var v = update.Package.Id.Version;
            string text = v.Major + "." + v.Minor + "." + v.Build;
            if (version.Length == 0) version = text;
        }
        bool silent = false;
        try { silent = context.CanSilentlyDownloadStorePackageUpdates; } catch (Exception) { }
        Emit("{\"type\":\"check\",\"count\":" + updates.Count.ToString(CultureInfo.InvariantCulture) +
             ",\"version\":" + Json(version) + ",\"mandatory\":" + Bool(mandatory) + ",\"silent\":" + Bool(silent) + "}");
        return 0;
    }

    static int Install(string hwndText)
    {
        StoreContext context = StoreContext.GetDefault();
        long hwnd;
        if (long.TryParse(hwndText, NumberStyles.Integer, CultureInfo.InvariantCulture, out hwnd) && hwnd != 0)
        {
            // Desktop apps must give the Store a parent window for its consent dialog.
            ((IInitializeWithWindow)(object)context).Initialize(new IntPtr(hwnd));
        }

        IReadOnlyList<StorePackageUpdate> updates = Await(context.GetAppAndOptionalStorePackageUpdatesAsync());
        if (updates.Count == 0)
        {
            Emit("{\"type\":\"result\",\"state\":\"NoUpdates\"}");
            return 0;
        }

        // Register the helper's restart now: Windows closes every process of the package while it
        // replaces the files. The app itself registers its own restart as well.
        RegisterApplicationRestart("relaunch", 0);

        bool silent = false;
        try { silent = context.CanSilentlyDownloadStorePackageUpdates; } catch (Exception) { }
        IAsyncOperationWithProgress<StorePackageUpdateResult, StorePackageUpdateStatus> operation = silent
            ? context.TrySilentDownloadAndInstallStorePackageUpdatesAsync(updates)
            : context.RequestDownloadAndInstallStorePackageUpdatesAsync(updates);

        operation.Progress = (info, status) =>
        {
            Emit("{\"type\":\"progress\",\"value\":" +
                 status.PackageDownloadProgress.ToString("0.0000", CultureInfo.InvariantCulture) +
                 ",\"state\":" + Json(status.PackageUpdateState.ToString()) + "}");
        };
        StorePackageUpdateResult result = Await(operation);
        Emit("{\"type\":\"result\",\"state\":" + Json(result.OverallState.ToString()) + ",\"silent\":" + Bool(silent) + "}");
        return result.OverallState == StorePackageUpdateState.Completed ? 0 : 3;
    }

    // Started again by Windows after the update ("relaunch"): open ZamuVault from its new version.
    static int Relaunch()
    {
        var entries = Await(Windows.ApplicationModel.Package.Current.GetAppListEntriesAsync());
        bool started = entries.Count > 0 && Await(entries[0].LaunchAsync());
        Emit("{\"type\":\"relaunch\",\"started\":" + Bool(started) + "}");
        return started ? 0 : 4;
    }

    // Sign-in start: ZamuVault.exe sits two folders up (resources\helper\ -> package root).
    static int LaunchInTray()
    {
        string root = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "..", ".."));
        var start = new ProcessStartInfo(Path.Combine(root, "ZamuVault.exe"), "--tray");
        start.UseShellExecute = false;
        start.WorkingDirectory = root;
        using (Process.Start(start)) { }
        return 0;
    }

    static int StartupGet()
    {
        StartupTask task = Await(StartupTask.GetAsync(StartupTaskId));
        EmitStartup(task.State);
        return 0;
    }

    // Enabling can fail when the user turned ZamuVault off in Task Manager or Settings > Startup:
    // Windows then keeps the user's choice and only the user can turn it on again there.
    static int StartupSet(bool enable)
    {
        StartupTask task = Await(StartupTask.GetAsync(StartupTaskId));
        StartupTaskState state = task.State;
        if (enable && state == StartupTaskState.Disabled) state = Await(task.RequestEnableAsync());
        else if (!enable && state == StartupTaskState.Enabled)
        {
            task.Disable();
            state = task.State;
        }
        EmitStartup(state);
        return 0;
    }

    static void EmitStartup(StartupTaskState state)
    {
        Emit("{\"type\":\"startup\",\"state\":" + Json(state.ToString()) + "}");
    }

    // A desktop shortcut to the installed app itself (shell:AppsFolder\<family>!ZamuDesk), the same
    // shortcut Windows makes when the app is dragged from Start to the desktop. It keeps working and
    // keeps its icon after every update, because it points at the app, not at a versioned folder.
    static int Shortcut(string action)
    {
        string file = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "ZamuVault.lnk");
        if (action == "create" && !File.Exists(file))
        {
            string family = Windows.ApplicationModel.Package.Current.Id.FamilyName;
            Exception failure = null;
            var worker = new Thread(() =>
            {
                IntPtr idList = IntPtr.Zero;
                try
                {
                    uint attributes;
                    int result = SHParseDisplayName("shell:AppsFolder\\" + family + "!ZamuDesk", IntPtr.Zero, out idList, 0, out attributes);
                    if (result != 0) Marshal.ThrowExceptionForHR(result);
                    var link = (IShellLinkW)new ShellLinkObject();
                    link.SetIDList(idList);
                    link.SetDescription("ZamuVault");
                    ((System.Runtime.InteropServices.ComTypes.IPersistFile)link).Save(file, true);
                }
                catch (Exception error) { failure = error; }
                finally { if (idList != IntPtr.Zero) Marshal.FreeCoTaskMem(idList); }
            });
            worker.SetApartmentState(ApartmentState.STA);
            worker.Start();
            worker.Join();
            if (failure != null) throw failure;
        }
        else if (action == "remove" && File.Exists(file))
        {
            File.Delete(file);
        }
        Emit("{\"type\":\"shortcut\",\"exists\":" + Bool(File.Exists(file)) + "}");
        return 0;
    }

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    static extern int SHParseDisplayName(string name, IntPtr bindContext, out IntPtr idList, uint attributesIn, out uint attributesOut);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
    static extern int RegisterApplicationRestart(string commandLine, int flags);

    // Waits for a WinRT operation without the System.Runtime.WindowsRuntime extensions.
    static T Await<T>(IAsyncOperation<T> operation)
    {
        using (var done = new ManualResetEventSlim(false))
        {
            operation.Completed = (op, status) => done.Set();
            if (operation.Status == AsyncStatus.Started) done.Wait();
            return Finish(operation.Status, operation.ErrorCode, operation.GetResults);
        }
    }

    static TResult Await<TResult, TProgress>(IAsyncOperationWithProgress<TResult, TProgress> operation)
    {
        using (var done = new ManualResetEventSlim(false))
        {
            operation.Completed = (op, status) => done.Set();
            if (operation.Status == AsyncStatus.Started) done.Wait();
            return Finish(operation.Status, operation.ErrorCode, operation.GetResults);
        }
    }

    static T Finish<T>(AsyncStatus status, Exception error, Func<T> results)
    {
        if (status == AsyncStatus.Completed) return results();
        if (status == AsyncStatus.Canceled) throw new OperationCanceledException();
        throw error ?? new InvalidOperationException("The Store operation failed.");
    }

    static void Emit(string line)
    {
        lock (Gate)
        {
            Console.Out.WriteLine(line);
            Console.Out.Flush();
        }
    }

    static string Bool(bool value) { return value ? "true" : "false"; }

    static string Json(string value)
    {
        if (value == null) return "null";
        var builder = new StringBuilder("\"");
        foreach (char c in value)
        {
            if (c == '"' || c == '\\') builder.Append('\\').Append(c);
            else if (c < 0x20) builder.Append("\\u").Append(((int)c).ToString("x4", CultureInfo.InvariantCulture));
            else builder.Append(c);
        }
        return builder.Append('"').ToString();
    }
}
