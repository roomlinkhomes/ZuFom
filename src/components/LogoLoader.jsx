function LogoLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-white">
      <img
        src="/trygrowth-icon.png"
        alt="TryGrowth"
        className="h-16 w-16 object-contain logo-pulse"
      />
      <style>{`
        @keyframes logoPulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.08);
            opacity: 0.75;
          }
        }
        .logo-pulse {
          animation: logoPulse 1.4s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

export default LogoLoader;