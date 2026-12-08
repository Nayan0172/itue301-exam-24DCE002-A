import parcelEvents from '../events/parcelEvents.js';

let registered = false;

export function registerNotificationListener() {
  if (registered) return;
  registered = true;

  parcelEvents.on('parcel-booked', (parcel) => {
    (async () => {
      console.log(`[${new Date().toISOString()}] [NOTIFY] start ${parcel.trackingId}`);
      await new Promise((resolve) => setTimeout(resolve, 2000));
      console.log(`[${new Date().toISOString()}] [NOTIFY] done ${parcel.trackingId}`);
    })().catch((error) => {
      console.error(`[${new Date().toISOString()}] [NOTIFY] failed ${parcel.trackingId}: ${error.message}`);
    });
  });
}
