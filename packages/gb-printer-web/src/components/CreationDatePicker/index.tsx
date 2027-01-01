import { DateTimePicker, LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDayjs } from '@mui/x-date-pickers/AdapterDayjs';
import dayjs, { type Dayjs } from 'dayjs';
import { fromCreationDate, toCreationDate } from 'gb-printer-schemas';
import React, { useEffect, useState } from 'react';
import { useSettingsStore } from '@/stores/stores';
import MuiCleanThemeProvider from '../MuiCleanThemeProvider';

interface Props {
  label: string;
  updateCreated: (value: string) => void;
  created?: string;
}

function CreationDatePicker({ label, created, updateCreated }: Props) {
  const { preferredLocale } = useSettingsStore();

  const [locale, setLocale] = useState<string | undefined>(undefined);

  // Keeps incomplete input inside the field: while typing "2019" the picker also emits the years 2, 20 and 201
  const [incompleteDate, setIncompleteDate] = useState<Dayjs | null>(null);

  const createdDate = created ? dayjs(fromCreationDate(created)) : undefined;

  useEffect(() => {
    (async () => {
      const localeImport = preferredLocale.toLowerCase();
      try {
        await import((`dayjs/locale/${localeImport}.js`));
        setLocale(localeImport);
      } catch {
        try {
          const fallbackLocaleImport = localeImport.split('-')[0];
          await import((`dayjs/locale/${fallbackLocaleImport}.js`));
          setLocale(fallbackLocaleImport);
        } catch {
          setLocale(undefined);
        }
      }
    })();
  }, [preferredLocale]);

  return (
    <MuiCleanThemeProvider>
      <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale={locale}>
        <DateTimePicker
          label={label}
          closeOnSelect={false}
          views={['year', 'month', 'day', 'hours', 'minutes', 'seconds']}
          value={incompleteDate ?? createdDate}
          onChange={(newDate: Dayjs | null, { validationError }) => {
            if (!newDate) {
              return;
            }

            if (validationError) {
              setIncompleteDate(newDate);
              return;
            }

            setIncompleteDate(null);
            updateCreated(toCreationDate(newDate.toDate()));
          }}
        />
      </LocalizationProvider>
    </MuiCleanThemeProvider>
  );
}

export default CreationDatePicker;
