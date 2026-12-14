import React from 'react';
import { fromPacificDateTimeInput, toPacificDateTimeInput } from './pacificTime';

interface DateTimeInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const DateTimeInput: React.FC<DateTimeInputProps> = ({ value, onChange, disabled = false }) => {
  return (
    <input
      type="datetime-local"
      value={toPacificDateTimeInput(value)}
      onChange={(event) => onChange(fromPacificDateTimeInput(event.target.value))}
      disabled={disabled}
      className="w-full h-10 px-3 text-sm border border-gray-200 rounded-md text-black bg-white disabled:bg-gray-50 disabled:cursor-not-allowed"
    />
  );
};

export default DateTimeInput;
