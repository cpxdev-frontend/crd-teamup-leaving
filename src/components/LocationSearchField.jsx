import { useEffect, useRef, useState } from 'react';
import { Autocomplete, TextField } from '@mui/material';

import { searchPlaces as fetchPlaces } from '../utils/photon';

const MIN_QUERY_LENGTH = 3;
const DEBOUNCE_MS = 450;
const MAX_CACHED_QUERIES = 30;
const searchCache = new Map();

const normalizeQuery = (text) => text.trim().toLowerCase();

const getCachedOptions = (query) => {
  if (!searchCache.has(query)) return null;

  const cached = searchCache.get(query);
  searchCache.delete(query);
  searchCache.set(query, cached);
  return cached;
};

const setCachedOptions = (query, options) => {
  searchCache.delete(query);
  searchCache.set(query, options);

  if (searchCache.size > MAX_CACHED_QUERIES) {
    searchCache.delete(searchCache.keys().next().value);
  }
};

export default function LocationSearchField({
  value,
  onChange,
  error,
  helperText,
}) {
  const [inputValue, setInputValue] = useState(value ?? '');
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);
  const abortRef = useRef(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  useEffect(() => () => {
    clearTimeout(timerRef.current);
    abortRef.current?.abort();
  }, []);

  const stopSearch = () => {
    clearTimeout(timerRef.current);
    abortRef.current?.abort();
  };

  const searchPlaces = (text) => {
    stopSearch();
    const query = text.trim();
    const cacheKey = normalizeQuery(text);
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    if (query.length < MIN_QUERY_LENGTH) {
      setOptions([]);
      setLoading(false);
      return;
    }

    const cachedOptions = getCachedOptions(cacheKey);
    if (cachedOptions) {
      setOptions(cachedOptions);
      setLoading(false);
      return;
    }

    setLoading(true);
    timerRef.current = setTimeout(async () => {
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const nextOptions = await fetchPlaces(query, {
          signal: controller.signal,
        });
        if (requestIdRef.current !== requestId) return;

        setCachedOptions(cacheKey, nextOptions);
        setOptions(nextOptions);
      } catch (fetchError) {
        if (fetchError.name !== 'AbortError' && requestIdRef.current === requestId) {
          setOptions([]);
        }
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    }, DEBOUNCE_MS);
  };

  const updateText = (text) => {
    onChange({ locationName: text });
  };

  return (
    <Autocomplete
      freeSolo
      fullWidth
      options={options}
      loading={loading}
      inputValue={inputValue}
      value={null}
      filterOptions={(items) => items}
      getOptionKey={(option) => (
        typeof option === 'string' ? option : option.key
      )}
      renderOption={(props, option) => (
        <li {...props}>
          {option.label}
        </li>
      )}
      getOptionLabel={(option) => (
        typeof option === 'string' ? option : option.label
      )}
      isOptionEqualToValue={(option, selected) => (
        typeof selected !== 'string' && option.id === selected.id
      )}
      noOptionsText={
        inputValue.trim().length < 3
          ? 'พิมพ์อย่างน้อย 3 ตัวอักษรเพื่อค้นหา'
          : 'ไม่พบสถานที่ — กด Enter เพื่อใช้ข้อความที่พิมพ์'
      }
      loadingText="กำลังค้นหาสถานที่…"
      onInputChange={(event, nextValue, reason) => {
        setInputValue(nextValue);

        if (reason === 'input') {
          updateText(nextValue);
          searchPlaces(nextValue);
        } else if (reason === 'clear') {
          stopSearch();
          setOptions([]);
          setLoading(false);
          updateText('');
        }
      }}
      onChange={(event, selected, reason) => {
        if (reason === 'selectOption' && selected && typeof selected === 'object') {
          stopSearch();
          requestIdRef.current += 1;
          setOptions([]);
          setLoading(false);
          setInputValue(selected.label);
          onChange({
            locationName: selected.label,
            coordinates: selected.coordinates,
          });
        } else if (reason === 'createOption' && typeof selected === 'string') {
          updateText(selected);
        } else if (reason === 'clear') {
          updateText('');
        }
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="ชื่อสถานที่"
          error={Boolean(error)}
          helperText={
            error || `${helperText} · ค้นหาและแสดงชื่อภาษาไทยเป็นหลัก (Photon/OpenStreetMap)`
          }
          placeholder="พิมพ์ชื่อสถานที่ภาษาไทย เช่น บางนา, สีลม"
          slotProps={{
            ...params.slotProps,
            htmlInput: {
              ...params.inputProps,
              ...params.slotProps?.htmlInput,
              autoComplete: 'off',
              autoCorrect: 'off',
              autoCapitalize: 'off',
              spellCheck: false,
            },
          }}
        />
      )}
    />
  );
}