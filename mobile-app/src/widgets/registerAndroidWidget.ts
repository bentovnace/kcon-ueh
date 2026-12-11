import { Platform } from 'react-native';
import { registerWidgetTaskHandler } from 'react-native-android-widget';
import { useKconStore } from '../store/kconStore';
import {
  kconAndroidWidgetTaskHandler,
  requestKconAndroidWidgetUpdates,
} from './androidWidgetTaskHandler';

let registered = false;

export function ensureAndroidWidgetRegistered(): void {
  if (registered || Platform.OS !== 'android') return;
  registered = true;

  try {
    registerWidgetTaskHandler(kconAndroidWidgetTaskHandler);
    void requestKconAndroidWidgetUpdates();
    useKconStore.subscribe((state, prev) => {
      if (
        state.activities !== prev.activities ||
        state.drlGroups !== prev.drlGroups ||
        state.baseCompletedCount !== prev.baseCompletedCount ||
        state.referenceNow !== prev.referenceNow ||
        state.ui.activeMascot !== prev.ui.activeMascot ||
        state.ui.curSlide !== prev.ui.curSlide
      ) {
        void requestKconAndroidWidgetUpdates();
      }
    });
  } catch {
    // Safe fallback if native bridge is unavailable in test/web environments
  }
}

ensureAndroidWidgetRegistered();
