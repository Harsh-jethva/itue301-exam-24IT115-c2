const parcelEvents = require('../events/parcelEvents');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | Sending SMS for ${trackingId} to ${destinationCity} (${email || 'customer'})`
    );

    // Simulate a 2-second external SMS gateway call
    await delay(2000);

    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | SMS sent for ${trackingId}`
    );
  } catch (err) {
    console.error(`[NOTIFY] error | ${new Date().toISOString()} | ${err.message}`);
  }
});
