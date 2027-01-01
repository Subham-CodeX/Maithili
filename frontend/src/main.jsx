import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import store from "./app/store";
import App from "./App";
import "./index.css";
import AuthInitializer from "./components/auth/AuthInitializer";

createRoot(
  document.getElementById("root")
).render(
  <StrictMode>

    <Provider store={store}>

      <BrowserRouter>

        <AuthInitializer>
          <App />
        </AuthInitializer>

        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,

            style: {
              background: "#FFF8E7",
              color: "#650F28",
              border: "1px solid #D4AF37",
            },
          }}
        />

      </BrowserRouter>

    </Provider>

  </StrictMode>
);