import Navbar from './Navbar';

// Navbar on top + centered content below. Every logged-in page uses this.
export default function Layout({ title, subtitle, children }) {
  return (
    <>
      <Navbar />
      <main className="container">
        {title && <h1 className="page-title">{title}</h1>}
        {subtitle && <p className="page-sub">{subtitle}</p>}
        {children}
      </main>
    </>
  );
}
