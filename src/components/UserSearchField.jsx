import { Autocomplete, TextField } from '@mui/material';

export default function UserSearchField({
  value,
  options,
  onChange,
  error,
  helperText,
  loading = false,
}) {
  return (
    <Autocomplete
      fullWidth
      options={options}
      value={value || null}
      loading={loading}
      loadingText="กำลังโหลดรายชื่อ…"
      noOptionsText="ไม่พบชื่อในรายชื่อ"
      onChange={(event, selected) => onChange(selected || '')}
      renderInput={(params) => (
        <TextField
          {...params}
          label="ชื่อผู้ลา"
          error={Boolean(error)}
          helperText={error || helperText}
          placeholder="พิมพ์ชื่อเพื่อค้นหา"
        />
      )}
    />
  );
}
