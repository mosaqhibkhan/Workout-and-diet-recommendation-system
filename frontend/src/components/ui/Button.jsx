const Button = ({ children, loading, onClick, type = "button" }) => {
  return (
    <button
      type={type}
      disabled={loading}
      onClick={onClick}
      className={`w-full rounded-[2px] border px-5 py-3.5 text-xs font-bold uppercase tracking-[0.16em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A] ${
        loading
          ? "cursor-not-allowed border-[#D6D2C9] bg-[#E3DFD6] text-[#5C5A55]"
          : "cursor-pointer border-[#1F4D3A] bg-[#1F4D3A] text-[#F5F3EE] hover:border-[#16382A] hover:bg-[#16382A]"
      }`}
    >
      {loading ? "Generating Plan..." : children}
    </button>
  );
};

export default Button;
