// const EventEmitter = require('events');
// const logger = require('../utils/logger');

// /**
 * Domain event bus powered by Node's built-in EventEmitter.
 * Decouples HTTP controllers from audit logging and side-effect listeners.
 */
class AppEventBus extends EventEmitter {}

const appEvents = new AppEventBus();

const registerListeners = () => {
  appEvents.on('auth:login', ({ userId, email, role }) => {
    logger.audit('auth:login', { userId, email, role });
  });

  appEvents.on('auth:register', ({ userId, email }) => {
    logger.audit('auth:register', { userId, email });
  });

  appEvents.on('booking:created', ({ bookingId, bookingReference, userId, propertyId, totalAmount }) => {
    logger.audit('booking:created', { bookingId, bookingReference, userId, propertyId, totalAmount });
  });

  appEvents.on('booking:cancelled', ({ bookingId, bookingReference, cancelledBy }) => {
    logger.audit('booking:cancelled', { bookingId, bookingReference, cancelledBy });
  });

  appEvents.on('booking:status_updated', ({ bookingId, status, updatedBy }) => {
    logger.audit('booking:status_updated', { bookingId, status, updatedBy });
  });

  appEvents.on('property:created', ({ propertyId, title, createdBy }) => {
    logger.audit('property:created', { propertyId, title, createdBy });
  });

  appEvents.on('property:updated', ({ propertyId, title, updatedBy }) => {
    logger.audit('property:updated', { propertyId, title, updatedBy });
  });

  appEvents.on('property:deleted', ({ propertyId, deletedBy }) => {
    logger.audit('property:deleted', { propertyId, deletedBy });
  });

  appEvents.on('review:created', ({ reviewId, propertyId, userId, rating }) => {
    logger.audit('review:created', { reviewId, propertyId, userId, rating });
  });
};

registerListeners();

module.exports = appEvents;
