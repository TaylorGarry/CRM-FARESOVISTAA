import React from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DateTimePicker } from '@mui/x-date-pickers/DateTimePicker';

interface DateTimeInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

const DateTimeInput: React.FC<DateTimeInputProps> = ({ value, onChange, disabled = false }) => {
  const parsed = value ? dayjs(value) : null;
  const handleChange = (date: Dayjs | null) => {
    onChange(date?.isValid() ? date.format('YYYY-MM-DDTHH:mm') : '');
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DateTimePicker
        value={parsed?.isValid() ? parsed : null}
        onChange={handleChange}
        disabled={disabled}
        slotProps={{
          field: { readOnly: true },
          textField: { fullWidth: true, size: 'small', slotProps: { htmlInput: { readOnly: true } } },
        }}
      />
    </LocalizationProvider>
  );
};

export default DateTimeInput;
