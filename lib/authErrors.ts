import { CredentialsSignin } from "next-auth";

/** Thrown from Credentials `authorize` when no user exists for the email. */
export class UserNotFoundError extends CredentialsSignin {
  code = "user_not_found";
}

/** Thrown when password does not match. */
export class InvalidCredentialsError extends CredentialsSignin {
  code = "invalid_credentials";
}

/** Thrown when the account was created via OAuth and has no password. */
export class OAuthOnlyAccountError extends CredentialsSignin {
  code = "oauth_only";
}

/** Thrown when credentials are valid but email is not verified. */
export class EmailNotVerifiedError extends CredentialsSignin {
  code = "email_not_verified";
}

export function credentialsErrorMessage(code: string | undefined): string {
  switch (code) {
    case "user_not_found":
      return "No account found with this email.";
    case "invalid_credentials":
      return "Invalid email or password.";
    case "email_not_verified":
      return "Please verify your email before logging in";
    case "oauth_only":
      return "This account uses Google sign-in. Continue with Google or reset your password to set one.";
    case "CredentialsSignin":
      return "Invalid email or password.";
    default:
      return "Sign-in failed. Please try again.";
  }
}
