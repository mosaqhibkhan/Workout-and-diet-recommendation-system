const SelectField = ({
  id,
  label,
  value,
  onChange,
  options,
}) => {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C5A55]"
      >
        {label}
      </label>

      <select
        id={id}
        value={value}
        onChange={onChange}
        className="rounded-[2px] border border-[#D6D2C9] bg-[#F5F3EE] px-3.5 py-2.5 text-sm font-medium text-[#161616] outline-none transition-colors focus:border-[#161616] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4D3A]"
      >
        {options.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default SelectField;
