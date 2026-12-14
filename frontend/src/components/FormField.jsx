// One label + input + error message. Used by every form.
export default function FormField({ label, name, value, onChange, error, type = 'text', as = 'input', children, ...rest }) {
  const props = { id: name, name, value, onChange, className: error ? 'input input-error' : 'input', ...rest };

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {as === 'textarea' && <textarea rows={3} {...props} />}
      {as === 'select' && <select {...props}>{children}</select>}
      {as === 'input' && <input type={type} {...props} />}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
