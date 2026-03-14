import { Platform } from 'react-native';

// Notification service temporarily disabled by user request (removed from app.json)


// export const requestNotificationPermissions = async () => {
//     if (Platform.OS === 'web') return false;
//     const { status: existingStatus } = await Notifications.getPermissionsAsync();
//     let finalStatus = existingStatus;
//     if (existingStatus !== 'granted') {
//         const { status } = await Notifications.requestPermissionsAsync();
//         finalStatus = status;
//     }
//     return finalStatus === 'granted';
// };

export const requestNotificationPermissions = async () => true;

export const scheduleVaccineNotification = async (vaccineName: string, date: Date) => {
    console.log('Notification scheduled (Mock):', vaccineName);
    return 'mock-id';
};

export const cancelAllNotifications = async () => {
    console.log('All notifications cancelled (Mock)');
};

export const scheduleGrowthAlertNotification = async (title: string, message: string) => {
    console.log('Growth alert scheduled (Mock):', title, message);
    return 'mock-id';
};
