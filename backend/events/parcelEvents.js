const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

// Export a single shared instance across the application
module.exports = new ParcelEvents();
