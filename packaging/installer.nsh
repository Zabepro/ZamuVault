; Extra steps for the ZamuVault setup (included by electron-builder.yml).
;
; On an update the default template keeps the existing shortcuts as they are,
; so shortcuts made by an older version keep their old AppUserModelID.
; Windows uses the shortcut with the app's AppUserModelID for the taskbar icon
; and for notifications, so every install or update refreshes their icon and ID.

!macro customPageAfterChangeDir
  ; This hook is expanded after app-builder disables details in common.nsh.
  ShowInstDetails hide
  !insertmacro MUI_PAGE_COMPONENTS
!macroend

!ifndef BUILD_UNINSTALLER
!ifndef GETPROCESSINFO_INCLUDED
!include "getProcessInfo.nsh"
Var pid
!endif
Var ZV_APP_WAS_RUNNING

!macro customInit
  StrCpy $ZV_APP_WAS_RUNNING "0"
  ${GetParameters} $R0
  ${GetOptions} $R0 "/ZamuVaultWasRunning=" $R1
  ${IfNot} ${Errors}
    StrCpy $ZV_APP_WAS_RUNNING "1"
  ${EndIf}
!macroend

!macro customCheckAppRunning
  SetDetailsPrint both
  DetailPrint "Installing ZamuVault to: $INSTDIR"
  !insertmacro IS_POWERSHELL_AVAILABLE
  ${GetProcessInfo} 0 $pid $1 $2 $3 $4
  ${if} $3 != "${APP_EXECUTABLE_FILENAME}"
    !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
    ${if} $R0 == 0
      StrCpy $ZV_APP_WAS_RUNNING "1"
      DetailPrint "Closing ZamuVault safely before installation..."
      Exec '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --installer-shutdown'
      Sleep 2000
      !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
      ${if} $R0 == 0
        !insertmacro KILL_PROCESS "${APP_EXECUTABLE_FILENAME}" 0
        Sleep 1000
        !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
        ${if} $R0 == 0
          !insertmacro KILL_PROCESS "${APP_EXECUTABLE_FILENAME}" 1
          Sleep 1000
          !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
          ${if} $R0 == 0
            MessageBox MB_OK|MB_ICONSTOP "ZamuVault could not be closed. Close the app and try again."
            Abort
          ${endIf}
        ${endIf}
      ${endIf}
    ${endIf}
  ${endIf}
!macroend

!macro customFinishPage
  !define MUI_FINISHPAGE_RUN
  !define MUI_FINISHPAGE_RUN_NOTCHECKED
  !define MUI_FINISHPAGE_RUN_FUNCTION "ZamuStartApp"
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW "ZamuFinishPageShow"
  !insertmacro MUI_PAGE_FINISH

  Function ZamuStartApp
    ${if} $ZV_APP_WAS_RUNNING == "1"
      StrCpy $1 "--updated"
    ${else}
      StrCpy $1 ""
    ${endif}
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" "$1"
  FunctionEnd

  Function ZamuFinishPageShow
    ${if} $ZV_APP_WAS_RUNNING == "1"
      SendMessage $mui.FinishPage.Run ${BM_SETCHECK} ${BST_CHECKED} 0
    ${endIf}
  FunctionEnd
!macroend
!endif

Section /o "Create a desktop shortcut" SEC_DESKTOP_SHORTCUT
  SectionIn 1
  CreateShortCut "$DESKTOP\ZamuVault.lnk" "$INSTDIR\ZamuVault.exe" "" "$INSTDIR\ZamuVault.exe" 0
SectionEnd

!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!macro customInstall
  ${if} ${FileExists} "$newStartMenuLink"
    CreateShortCut "$newStartMenuLink" "$INSTDIR\ZamuVault.exe" "" "$INSTDIR\ZamuVault.exe" 0
    WinShell::SetLnkAUMI "$newStartMenuLink" "${APP_ID}"
  ${endIf}
  SectionGetFlags ${SEC_DESKTOP_SHORTCUT} $0
  IntOp $0 $0 & ${SF_SELECTED}
  ${if} $0 == 0
    ${if} ${isUpdated}
      ; Keep the existing desktop shortcut during every in-place update.
      ${if} ${FileExists} "$newDesktopLink"
        WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
      ${else}
        ${if} $oldDesktopLink != $newDesktopLink
        ${andIf} ${FileExists} "$oldDesktopLink"
          Rename "$oldDesktopLink" "$newDesktopLink"
          WinShell::UninstShortcut "$oldDesktopLink"
          WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
        ${endIf}
      ${endIf}
    ${else}
      ${if} ${FileExists} "$newDesktopLink"
        WinShell::UninstShortcut "$newDesktopLink"
        Delete "$newDesktopLink"
      ${endIf}
    ${endIf}
  ${else}
    CreateShortCut "$newDesktopLink" "$INSTDIR\ZamuVault.exe" "" "$INSTDIR\ZamuVault.exe" 0
    WinShell::SetLnkAUMI "$newDesktopLink" "${APP_ID}"
  ${endIf}
  ClearErrors
  ; Ask Explorer to reload shortcut and icon information.
  System::Call 'Shell32::SHChangeNotify(i 0x8000000, i 0, i 0, i 0)'
!macroend

!macro customUnInstall
  ${ifNot} ${isKeepShortcuts}
    ${if} ${FileExists} "$oldDesktopLink"
      WinShell::UninstShortcut "$oldDesktopLink"
      Delete "$oldDesktopLink"
    ${endIf}
  ${endIf}
!macroend
