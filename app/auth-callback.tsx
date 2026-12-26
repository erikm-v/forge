import { Redirect } from 'expo-router';

/** Landing route for the OAuth deep link on native; the code exchange happens in sync.ts. */
export default function AuthCallback() {
  return <Redirect href="/" />;
}
