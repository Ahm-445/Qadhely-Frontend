
import { Redirect } from "expo-router";
import { useAuth } from "../../hooks/useAuth";

export default function Index() {
  const { isAuthenticated, isLoading } = useAuth();

  // wait for the session saved on the phone, or a logged-in user would be sent to Login at launch
  if (isLoading) return null;

  if (isAuthenticated) {
    return <Redirect href="/Home" />;
  }

  return <Redirect href="/Login" />;
}
