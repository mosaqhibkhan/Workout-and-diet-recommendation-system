const ErrorAlert = ({ message }) => {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="mb-5 rounded-[2px] border border-[#9E3B24] bg-[#F7ECE9] px-4 py-3 text-sm font-medium text-[#9E3B24]"
    >
      <span className="mr-2 font-mono text-xs font-bold uppercase tracking-wider">
        Error:
      </span>
      {message}
    </div>
  );
};

export default ErrorAlert;
