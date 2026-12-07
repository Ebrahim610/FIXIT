// MODEL (device feature): haptic feedback with expo-haptics (Lab 07).
// The user can feel that a job step or a review was saved, or that something went wrong.
import * as Haptics from 'expo-haptics';

export async function successFeedback() {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // no vibration motor: the app still works
  }
}

export async function errorFeedback() {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {
    // no vibration motor: the app still works
  }
}

export async function tapFeedback() {
  try {
    await Haptics.selectionAsync();
  } catch {
    // no vibration motor: the app still works
  }
}
