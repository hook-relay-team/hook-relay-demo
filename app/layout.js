import './globals.css';

export const metadata = { title: 'HookRelay demo' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
