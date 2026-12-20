import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState } from 'react';

interface PinInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Text for the show / hide button. */
  showLabel: string;
  hideLabel: string;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  size?: 'md' | 'lg';
}

const MIN = 4;
const MAX = 8;

/**
 * PIN entry as a row of boxes. One real input sits on top of the boxes, so typing, pasting, the
 * keyboard, screen readers and password managers all work as with a normal field. Four boxes are
 * shown and more appear as the PIN grows, up to eight.
 */
export const PinInput = forwardRef<HTMLInputElement, PinInputProps>(function PinInput(
  { id, label, value, onChange, showLabel, hideLabel, disabled, invalid, describedBy, size = 'md' },
  ref
) {
  const [visible, setVisible] = useState(false);
  const [focused, setFocused] = useState(false);
  const boxes = Math.min(MAX, Math.max(MIN, value.length + (value.length < MAX ? 1 : 0)));
  const active = Math.min(value.length, MAX - 1);

  return (
    <div className="flex items-center gap-2">
      <div className="zv-pin" data-size={size} data-invalid={invalid ? '' : undefined} data-disabled={disabled ? '' : undefined}>
        <input
          id={id}
          ref={ref}
          type={visible ? 'text' : 'password'}
          inputMode="numeric"
          autoComplete="off"
          pattern="[0-9]*"
          maxLength={MAX}
          value={value}
          disabled={disabled}
          aria-label={label}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, '').slice(0, MAX))}
          className="zv-pin-input"
        />
        {Array.from({ length: boxes }, (_, index) => {
          const digit = value[index];
          return (
            <span
              key={index}
              aria-hidden="true"
              className="zv-pin-box"
              data-filled={digit ? '' : undefined}
              data-active={focused && index === active ? '' : undefined}
            >
              {digit ? (visible ? digit : <span className="zv-pin-dot" />) : null}
            </span>
          );
        })}
      </div>
      <button
        type="button"
        className="zv-btn-ghost zv-sm zv-icon-btn shrink-0"
        onClick={() => setVisible((current) => !current)}
        disabled={disabled}
        aria-pressed={visible}
        aria-controls={id}
        title={visible ? hideLabel : showLabel}
        aria-label={visible ? hideLabel : showLabel}
      >
        {visible ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
      </button>
    </div>
  );
});
