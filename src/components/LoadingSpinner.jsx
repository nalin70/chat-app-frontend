const LoadingSpinner = ({ size = 'md', label }) => {
  return (
    <div className={`loading-spinner-wrap size-${size}`}>
      <div className="spinner" />
      {label && <p className="loading-label">{label}</p>}
    </div>
  );
};

export default LoadingSpinner;
