import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import { createToastQueue, toastActions, toastFor } from './toasts';
import type { NotificationItem } from '../shared/types';

let next = 0;
function item(partial: Partial<NotificationItem>): NotificationItem {
  next += 1;
  return {
    id: `n${next}`, kind: 'file', titleKey: 'newFile', subject: 'CV.pdf', detail: 'Downloads',
    targetSection: 'files', createdAt: new Date().toISOString(), read: false, ...partial,
  };
}

test('toasts: one event names what happened and to what, in the chosen language', () => {
  const file = item({});
  assert.deepEqual(toastFor([file], 'sw'), { title: 'Faili mpya kwenye Downloads', body: 'CV.pdf', target: file });
  assert.equal(toastFor([file], 'en')?.title, 'New file in Downloads');

  const account = item({ kind: 'browser', titleKey: 'browserAccount', subject: 'Google Chrome', detail: 'ju***@gmail.com' });
  assert.deepEqual(toastFor([account], 'en'), {
    title: 'Account signed in to Google Chrome', body: 'ju***@gmail.com', target: account,
  });
  const folder = item({ titleKey: 'newFolder', subject: 'Picha', count: 24 });
  assert.equal(toastFor([folder], 'sw')?.title, 'Folda mpya kwenye Downloads');
});

test('toasts: action buttons follow the chosen language', () => {
  assert.deepEqual(toastActions('sw'), { openReview: 'Kagua', lock: 'Funga' });
  assert.deepEqual(toastActions('en'), { openReview: 'Open review', lock: 'Lock' });
});

test('toasts: several events become one summary that opens the latest', () => {
  const events = [
    item({}),
    item({ kind: 'app', titleKey: 'newApp', subject: 'AnyDesk', targetSection: 'apps' }),
    item({ kind: 'app', titleKey: 'newInstaller', subject: 'vlc.exe', targetSection: 'apps' }),
    item({ kind: 'browser', titleKey: 'browserAccount', subject: 'Microsoft Edge', targetSection: 'browsers' }),
  ];
  const toast = toastFor(events, 'sw');
  assert.equal(toast?.title, 'Matukio 4 mapya katika zamu');
  assert.equal(toast?.body, 'Faili: 1 · Programu: 2 · Akaunti: 1. Bofya kukagua.');
  assert.equal(toast?.target, events[3]);
});

test('toasts: routine browser events from older versions are not shown', () => {
  assert.equal(toastFor([item({ kind: 'browser', titleKey: 'browserOpened' })], 'en'), null);
  const file = item({});
  assert.equal(toastFor([item({ kind: 'browser', titleKey: 'browserActivity' }), file], 'en')?.target, file);
});

test('toasts: events a moment apart are shown together, later ones in a new batch', async () => {
  const batches: string[][] = [];
  const queue = createToastQueue(items => batches.push(items.map(entry => entry.subject)), 60);
  queue.add(item({ subject: 'a' }));
  queue.add(item({ subject: 'b' }));
  await delay(120);
  queue.add(item({ subject: 'c' }));
  await delay(120);
  assert.deepEqual(batches, [['a', 'b'], ['c']]);
  queue.add(item({ subject: 'never shown' }));
  queue.dispose();
  await delay(120);
  assert.equal(batches.length, 2);
});
