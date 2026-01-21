import { ReactNode } from "react";

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", width: "100%" }}>
      <header
        style={{
          padding: "1rem",
          borderBottom: "1px solid #333",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          backgroundColor: "#1e1e1e",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "1.2rem", fontWeight: 600 }}>PortKey Manager</h1>
        <div style={{ fontSize: "0.8rem", color: "#888" }}>v1.0.0</div>
      </header>
      <main style={{ flex: 1, padding: "1rem", overflowY: "auto" }}>{children}</main>
    </div>
  );
}
