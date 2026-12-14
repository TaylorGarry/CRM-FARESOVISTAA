import React from 'react';
import dayjs, { type Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { getPacificDateKey } from './pacificTime';

dayjs.extend(customParseFormat);

interface DateInputProps {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
}

const DATE_FORMAT = 'MM/DD/YYYY';

const DateInput: React.FC<DateInputProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const parsedValue = value ? dayjs(value, DATE_FORMAT, true) : null;

  const handleChange = (date: Dayjs | null) => {
    onChange(date?.isValid() ? date.format(DATE_FORMAT) : '');
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        value={parsedValue?.isValid() ? parsedValue : null}
        referenceDate={dayjs(getPacificDateKey(new Date())).hour(12)}
        onChange={handleChange}
        format={DATE_FORMAT}
        disabled={disabled}
        closeOnSelect
        slotProps={{
          field: { readOnly: true },
          textField: {
            fullWidth: true,
            size: 'small',
            className: 'w-full',
            slotProps: {
              htmlInput: { 'aria-label': 'Choose date', readOnly: true },
            },
            sx: {
              '& .MuiOutlinedInput-root': {
                minHeight: 40,
                borderRadius: '0.5rem',
                backgroundColor: disabled ? '#f8fafc' : '#fff',
                color: '#1e293b',
                fontSize: '0.875rem',
                '& fieldset': { borderColor: '#cbd5e1' },
                '&:hover fieldset': { borderColor: '#94a3b8' },
                '&.Mui-focused fieldset': {
                  borderColor: '#0284c7',
                  borderWidth: 2,
                },
              },
              '& .MuiInputBase-input': { padding: '9px 12px' },
              '& .MuiInputAdornment-root .MuiIconButton-root': {
                color: '#0284c7',
                borderRadius: '0.5rem',
                '&:hover': { backgroundColor: '#f0f9ff' },
              },
            },
          },
          popper: {
            sx: {
              '& .MuiPaper-root': {
                borderRadius: '16px',
                border: '1px solid #e2e8f0',
                boxShadow: '0 18px 50px rgba(15, 23, 42, 0.18)',
                overflow: 'hidden',
              },
              '& .MuiPickersCalendarHeader-label': {
                color: '#0f172a',
                fontWeight: 700,
              },
              '& .MuiDayCalendar-weekDayLabel': {
                color: '#64748b',
                fontWeight: 600,
              },
              '& .MuiPickersDay-root.Mui-selected': {
                backgroundColor: '#0284c7',
                '&:hover': { backgroundColor: '#0369a1' },
              },
              '& .MuiPickersDay-root:not(.Mui-selected):hover': {
                backgroundColor: '#e0f2fe',
              },
              '& .MuiPickersYear-yearButton.Mui-selected': {
                backgroundColor: '#0284c7',
              },
            },
          },
        }}
      />
    </LocalizationProvider>
  );
};

export default DateInput;
