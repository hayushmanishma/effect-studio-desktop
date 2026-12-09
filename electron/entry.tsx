import { createRoot } from "react-dom/client";
import { VanishWorkspace } from "../src/components/vanish-workspace";
import "../src/styles.css";
const root = document.getElementById("root");
if (root) createRoot(root).render(<VanishWorkspace />);
