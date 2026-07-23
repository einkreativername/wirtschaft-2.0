/**
 * UserError — Domain-Errors für das user-Modul.
 *
 * Wird vom userService geworfen, vom Route-Handler in HTTP-Status übersetzt.
 */
export class UserError extends Error {
  public code: string;
  public statusCode: number;
  constructor(message: string, code: string, statusCode: number = 400) {
    super(message);
    this.name = 'UserError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export class UserNotFoundError extends UserError {
  constructor(message = 'User not found') {
    super(message, 'USER_NOT_FOUND', 404);
    this.name = 'UserNotFoundError';
  }
}

export class EmailAlreadyExistsError extends UserError {
  constructor(message = 'Email already registered') {
    super(message, 'EMAIL_EXISTS', 409);
    this.name = 'EmailAlreadyExistsError';
  }
}

export class IdorDeniedError extends UserError {
  constructor(message = 'IDOR check failed') {
    super(message, 'IDOR_DENIED', 403);
    this.name = 'IdorDeniedError';
  }
}

export class ProfileNotFoundError extends UserError {
  constructor(message = 'Profile not found') {
    super(message, 'PROFILE_NOT_FOUND', 404);
    this.name = 'ProfileNotFoundError';
  }
}

export class GroupNotFoundError extends UserError {
  constructor(message = 'Group not found') {
    super(message, 'GROUP_NOT_FOUND', 404);
    this.name = 'GroupNotFoundError';
  }
}

export class GroupMembershipError extends UserError {
  constructor(message: string, code: string = 'GROUP_MEMBERSHIP_ERROR', statusCode: number = 400) {
    super(message, code, statusCode);
    this.name = 'GroupMembershipError';
  }
}
