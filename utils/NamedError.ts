interface NamedErrorInterface {
  name: string;
  message: string;
}

/**
 * Abstract Class NamedError.
 * This is an abstract base class which means you can't make instances of this only inherit from it.
 *
 * @class NamedError
 *
 * @param {string} name - Name of the error.
 * @param {string} message - Message of the error.
 */
export class NamedError extends Error implements NamedErrorInterface {
  name: string;

  constructor(name: string, message: string) {
    super(message);
    // Todo add logging here
    // This if makes this class abstract! You are supposed to only inherit this class.
    if (this.constructor === NamedError) {
      console.warn("Try to not instantiated NamedError directly but to inherit it instead.");
      // throw new Error("Abstract classes can't be instantiated.");
    }
    this.name = name;
  }

  static is_error(error: unknown): error is NamedErrorInterface {
    return is_error(error);
  }
}

/**
 * An object that can be thrown when something is not supported. The message is:
 * ${thing} is not supported!
 * @param thing_which_is_not_supported {string} - The thing that is/are not supported
 * @class NotSupported
 */
export class NotSupported extends NamedError implements NamedErrorInterface {
  thing_which_is_not_supported: string;

  constructor(thing_which_is_not_supported: string) {
    super("not-supported!", `${thing_which_is_not_supported} is/are not supported!`);
    this.thing_which_is_not_supported = thing_which_is_not_supported;
  }
}

/**
 * Error that can be trown to signify that there are no keys available.
 * @class NoKeysAvailable
 */
export class NoKeysAvailableError extends NamedError implements NamedErrorInterface {
  constructor() {
    super(
      "no-keys-available!",
      "You don't have any keys available atm. Either invite people or get a subscription. Its only 1.20 per month to stay up to date with whoever you want."
    );
  }
}

export class NotVerifiedError extends NamedError {
  constructor(thing_which_is_not_verified: string) {
    thing_which_is_not_verified ??= "Something";

    super("not-verified!", `${thing_which_is_not_verified} is not verified.`);
  }
}

export class NonMatchingStateError extends NamedError {
  constructor(service_name: string) {
    const message = `Could not verify ${service_name} oath state with what was expected. Another authorization must have started. Don't worry just try again.`;
    super("non-matching-state!", message);
  }
}

export class NoActiveDevice extends NamedError {
  constructor(servicename: string) {
    super(
      "no-active-device!",
      `No active device found for ${servicename} playback. Connect a device.`
    );
  }
}

/**
 * An error that can be thrown when with a response code 403.
 * @param {string} service_name=undefined - The service the access token belongs to. Used for the message.
 *
 * @class ForbiddenRequestError
 */
export class ForbiddenRequestError extends NamedError {
  service_name: string | undefined;

  constructor(
    service_name: string | undefined = undefined,
    message: undefined | string = undefined
  ) {
    const name = "forbidden-request!";
    if (message === undefined) {
      if (service_name) {
        message = `Bad ${service_name} OAuth request (wrong consumer key, bad nonce, expired timestamp...). Unfortunately, re-authenticating the user won't help here.!`;
      } else {
        message =
          "Bad OAuth request (wrong consumer key, bad nonce, expired timestamp...). Unfortunately, re-authenticating the user won't help here!";
      }
    }
    super(name, message);
    this.service_name = service_name;
  }
}

/**
 * An error that can be thrown when something goes wrong with the cache.
 * @param {string} message=undefined - The message
 *
 * @class CacheError
 */
class CacheError extends NamedError {
  constructor(message: string | undefined = undefined) {
    const name = "cache-error!";
    if (message === undefined) {
      message = "Something went wrong with the cache.";
    }
    super("cache-error!", message);
  }
}

/**
 * An exception used to notify that something was not created.
 * @class NotModified
 *
 */
export class NotCreated extends NamedError {
  constructor(thing_not_created: undefined | string) {
    const message = thing_not_created
      ? `${thing_not_created} was not created!`
      : "Something was not created.";
    super("not-created", message);
  }
}

/**
 * An exception used to notify that something was not modified. Can be used for 304 responses.
 * @class NotModified
 *
 */
export class NotModified extends NamedError {
  constructor(thing_not_modified: undefined | string = undefined) {
    const message = thing_not_modified
      ? `${thing_not_modified} was not modified!`
      : "Something was not modified.";
    super("not-modified", message);
  }
}

/**
 * An error that can be thrown when an access token is expired. Appropriate for response code 401.
 * @param {string} service_name=undefined - The service the access token belongs to. Used for the message.
 *
 * @class ExpiredTokenError
 */
export class ExpiredTokenError extends NamedError {
  service_name: string | undefined;

  constructor(service_name: string | undefined = undefined) {
    const name = "expired-token!";
    let message;
    if (service_name) {
      message = `The ${service_name} access token has expired!`;
    } else {
      message = `The access token has expired!`;
    }
    super(name, message);
    this.service_name = service_name;
  }
}

/**
 * An error that can be thrown when a rate limit is hit. Appropriate for response code 429.
 *
 * @param {string} [service_name=undefined] - The service the access token belongs to. Used for the message if no message is given.
 * @param {string} [message=undefined] - The message from the service if there is any.
 *
 * @class HitRatelimitError
 */
export class HitRatelimitError extends NamedError {
  service_name: string | undefined;

  constructor(
    service_name: undefined | string = undefined,
    message: undefined | string = undefined
  ) {
    const name = "hit-rate-limit!";
    if (message === undefined) {
      if (service_name) {
        message = `Hit ${service_name}'s rate limit!`;
      } else {
        message = `A rate limit was reached!`;
      }
    }
    super(name, message);
    this.service_name = service_name;
  }
}

/**
 * Class NotLoggedInError.
 * Error that can be raised when the user is not logged in  but has to be for this action.
 * You can change the message to give more information about the action that the used needed to be logged in for
 *
 * @param {string} [message] - You can customise the message if you want to tell more about the action
 * @class NotLoggedInError
 */
export class NotLoggedInError extends NamedError {
  constructor(message = "You are not logged in but needed to be logged in for something!") {
    const name = "not-logged-in!";
    super(name, message);
  }
}

/**
 * Class NotLoggedInError.
 * Error that can be raised when the user is not logged in  but has to be for this action.
 * You can change the message to give more information about the action that the used needed to be logged in for
 *
 * @param {string} [service_name = undefined] - The service name that is invalid. If given the message will include it.
 *
 * @class InvalidServiceError
 */
export class InvalidServiceError extends NamedError {
  // Error that can be raised when an actions is taken but the service name is not valid
  constructor(service_name: undefined | string = undefined) {
    const name = "invalid-service";
    let message = "Invalid service name!";
    if (service_name !== undefined) {
      message = `${service_name} is an invalid service name!`;
    }
    super(name, message);
  }
}

/**
 * An error that can be thrown when trying to unlink something that is already not linked
 *
 * @param {string} [thing_that_already_not_linked=undefined] - The name of the thing that is already not linked.
 * @class AlreadyNotLinkedError
 */
class AlreadyNotLinkedError extends NamedError {
  constructor(thing_that_is_already_not_linked: undefined | string = undefined) {
    const name = "already-not-linked!";
    let message = "This is already not linked!";
    if (thing_that_is_already_not_linked !== undefined) {
      message = `${thing_that_is_already_not_linked} is already not linked!`;
    }
    super(name, message);
  }
}

/**
 * An error that can be thrown when trying to link something that is already linked
 *
 * @param {string} [thing_that_already_linked=undefined] - The name of the thing that already linked.
 * @class AlreadyLinkedError
 */
export class AlreadyLinkedError extends NamedError {
  constructor(thing_that_is_already_linked: undefined | string = undefined) {
    const name = "already-linked!";
    let message = "This is already linked!";
    if (thing_that_is_already_linked !== undefined) {
      message = `${thing_that_is_already_linked} is already linked!`;
    }
    super(name, message);
  }
}

/**
 * An error that can be thrown when trying to do something with something that is not linked
 *
 * @param {string} [thing_that_is_not_linked=undefined] - The name of the thing that is not linked.
 *
 * @class NotLinkedError
 */
export class NotLinkedError extends NamedError {
  constructor(thing_that_is_not_linked: undefined | string = undefined) {
    const name = "not-linked!";
    let message = "You want to do something with something but that something is not linked!";
    if (thing_that_is_not_linked !== undefined) {
      message = `${thing_that_is_not_linked} is not linked!`;
    }
    super(name, message);
  }
}

/** The error to represent errors from a Service. So for instance if the spotify api gives can give an error use this.
 *
 * @class ServiceError
 *
 * @param {string} service_name - The service that gives the error
 *
 * @param {string} [error_message=undefined] - The error message from the service
 *
 */
export class ServiceError extends NamedError {
  service_error: string;
  service_name: string | undefined;

  constructor(service_name: string, error_message: undefined | string = undefined) {
    const name = "service-error!";
    console.log(error_message, "error message");
    if (error_message === undefined) {
      error_message = `Service ${service_name} gave an error.`;
    } else {
      error_message = `${service_name} Error: ${error_message}`;
    }
    super(name, error_message);
    this.service_error = error_message;
    this.service_name = service_name;
  }
}

/**
 * Error that can be thrown when you are doing that is not implemented
 * @class NotImplementedError
 */
export class NotImplementedError extends NamedError {
  constructor(what?: string) {
    const name = "not-implemented!";
    const message = `You are trying to do ${what ? what : "something"}that is not implemented!`;
    super(name, message);
  }
}

/**
 * Error that can be thrown when you did not delete something for some reason.
 * @param {string} [delete_thing=undefined] - Thing you are trying to delete.
 * @class NotDeleted
 */
export class NotDeleted extends NamedError {
  constructor(delete_thing: undefined | string = undefined) {
    const name = "not-deleted!";
    let message = "You tried to delete something but it was not deleted!";
    if (delete_thing !== undefined) {
      message = `${delete_thing} was not deleted!`;
    }
    super(name, message);
  }
}

/**
 * An exception that can be raised if a request did not return any content
 * @class NoContentFromRequest
 * @param {string} url -
 */
export class NoContentFromRequest extends NamedError {
  url: string | URL;

  constructor(url: string | URL) {
    const message = `Request to ${url} did not return content`;
    super("no-content", message);
    this.url = url;
  }
}

/**
 * Raised when something does not exist and it is a problem
 */
export class DoesNotExistError extends NamedError {
  thing_that_does_not_exist: string | undefined;

  constructor(thing_that_does_not_exist: undefined | string = undefined) {
    if (thing_that_does_not_exist === undefined) {
      thing_that_does_not_exist = "Something";
    }
    const message = `${thing_that_does_not_exist} does not exist and it is a problem`;
    super("does-not-exist", message);
    this.thing_that_does_not_exist = thing_that_does_not_exist;
  }
}

// Get the name of a variable
function name(input: object) {
  return Object.keys(input)[0];
}

/**
 *
 * @class MissingRequiredError
 *
 * @param {string} missing_name - Name of the thing that is missing
 * @param {string} what="something" - On what or where your thing is missing. Act like the first word of this sentence is 'a' like a ${what}
 * @param {string} when="doing~something"- When this happened, act like `when` is the first word of the sentence
 *
 * @summary An error that can be thrown when something required was missing.
 *
 * @description The message is made like this: There was a ${missing_name} missing on ${what} when ${when}.
 */
export class MissingRequiredError extends NamedError {
  constructor(missing_name: string, on_what = "something", when = "doing something") {
    let n = "";
    try {
      const vowels = new Set(["e", "i", "a", "u", "o"]);
      if (vowels.has(missing_name[0])) n = "n";
    } catch (e) {
      n = "";
    }
    super(
      "missing-required!",
      `There was a${n} ${missing_name} missing on ${on_what} when ${when}.`
    );
  }
}

/**
 * You can raise this when something went wrong in a cloud action
 */
export class CloudActionError extends NamedError {
  constructor(error: unknown) {
    let error_str;
    try {
      error_str = JSON.stringify(error);
    } catch (_) {
      error_str = String(error);
    }
    super("cloud-action-error!", error_str);
  }
}

/**
 * An exception that can be raised if a token is still fresh and thus does not need to refreshed.
 * @class TokenStillFresh
 * @param {string} [service_name] - Service name the token belongs
 */
export class TokenStillFresh extends NamedError {
  service_name: string;

  constructor(service_name: string) {
    super("still-fresh!", `Token from ${service_name} is still fresh!`);
    this.service_name = service_name;
  }
}

/**
 * An exception that can be raised when something does not exist (yet). but it is not really a problem
 * @class DoesNotExist
 * @param {string} message=["Something does not exist (yet)"] - The message describing the thing that does not exist.
 */
export class DoesNotExist extends NamedError {
  constructor(what: string) {
    super("does-not-exist!", `${what} does not exist (yet)`);
  }
}

export class DeprecatedError extends NamedError {
  constructor(what: string, recommendation: string) {
    recommendation =
      recommendation.charAt(0).toUpperCase() + recommendation.slice(1, recommendation.length);
    super("deprecated", `${what} is deprecated. ${recommendation}`);
  }
}

export class NotAllowedError extends NamedError {
  constructor(what: string) {
    super("not-allowed!", `You tried to ${what} but this is NOT allowed`);
  }
}

export class PermissionDenied extends NamedError {
  constructor(who: string, what: string) {
    super("permission-denied!", `${who} denied permission to ${what}.`);
  }
}

type NamedErrorType =
  | NamedError
  | ServiceError
  | ExpiredTokenError
  | ForbiddenRequestError
  | HitRatelimitError
  | NotLoggedInError
  | DoesNotExist
  | InvalidServiceError
  | NotLinkedError
  | NotDeleted
  | NotModified
  | NotCreated
  | AlreadyLinkedError
  | AlreadyNotLinkedError
  | NoKeysAvailableError
  | CacheError
  | NotImplementedError
  | DoesNotExistError
  | MissingRequiredError
  | CloudActionError
  | DeprecatedError
  | NonMatchingStateError
  | NotVerifiedError
  | PermissionDenied
  | NotAllowedError
  | NotSupported;

/**
 * Check if an object is an Error or NamedError
 * @param error
 * @returns {boolean}
 */
export function is_error(error: any): error is NamedError {
  // Keep extending this with all the errors we make.
  // Check if it is one of the errors. This should follow ziphian distribution order.
  return (
    error instanceof Error || // todo This should not be here right becuase Error is not named error.  where do we actually use this.?
    error instanceof NamedError ||
    error instanceof ServiceError ||
    error instanceof ExpiredTokenError ||
    error instanceof ForbiddenRequestError ||
    error instanceof HitRatelimitError ||
    error instanceof NotLoggedInError ||
    error instanceof TokenStillFresh ||
    error instanceof DoesNotExist ||
    error instanceof InvalidServiceError ||
    error instanceof NotLinkedError ||
    error instanceof NotDeleted ||
    error instanceof NotModified ||
    error instanceof NotCreated ||
    error instanceof AlreadyLinkedError ||
    error instanceof CloudActionError ||
    error instanceof AlreadyNotLinkedError ||
    error instanceof NotAllowedError ||
    error instanceof NoKeysAvailableError ||
    error instanceof CacheError ||
    error instanceof NotImplementedError ||
    error instanceof DoesNotExistError ||
    error instanceof MissingRequiredError ||
    error instanceof NonMatchingStateError ||
    error instanceof NotVerifiedError ||
    error instanceof PermissionDenied ||
    error instanceof DeprecatedError ||
    error instanceof NotSupported ||
    error instanceof NoActiveDevice
  );
}

/**
 * Sometimes it is usefull to throw an error in a function
 * @param {NamedErrorType} error - error to raise
 */
export function raise(error: NamedErrorType) {
  throw error;
}

export const errors = {
  NotAllowedError,
  CloudActionError,
  ServiceError,
  NotLoggedInError,
  ExpiredTokenError,
  HitRatelimitError,
  ForbiddenRequestError,
  NotDeleted,
  NonMatchingStateError,
  NotModified,
  NotCreated,
  PermissionDenied,
  InvalidServiceError,
  NotImplementedError,
  AlreadyNotLinkedError,
  CacheError,
  NotLinkedError,
  NoContentFromRequest,
  DoesNotExistError,
  MissingRequiredError,
  AlreadyLinkedError,
  NoKeysAvailableError,
  TokenStillFresh,
  DoesNotExist,
  NotVerifiedError,
  NotSupported,
  NoActiveDevice,
  raise,
};
