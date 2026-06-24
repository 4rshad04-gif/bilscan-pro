import "./globals.css";

export const metadata = {
  title: "BilScan Pro - Project Expense Tracker",
  description: "AI receipt scanning and project expense tracking system for families",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
