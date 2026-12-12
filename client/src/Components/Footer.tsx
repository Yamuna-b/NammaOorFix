export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-12">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="text-center">
          <p className="text-gray-700 text-sm font-medium">NammaOorFix — Civic Issue Reporting & Resolution Portal</p>
          <p className="text-gray-500 text-xs mt-1">
            © {new Date().getFullYear()} NammaOorFix. Bridging citizens and municipal departments.
          </p>
        </div>
      </div>
    </footer>
  );
}
