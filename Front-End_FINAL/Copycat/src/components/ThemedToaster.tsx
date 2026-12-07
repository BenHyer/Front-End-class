import { Toaster } from "sonner";
import { useTheme } from "../context/theme";

// Toasts ("Deck saved", errors) follow the dark/light choice.
export default function ThemedToaster() {
  const { theme } = useTheme();
  return <Toaster theme={theme} position="top-center" richColors />;
}
