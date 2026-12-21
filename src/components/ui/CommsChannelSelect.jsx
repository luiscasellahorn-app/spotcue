import React, { useMemo } from 'react';
import { useLang } from '../../i18n/LangContext.jsx';
import { getCommsChannelList } from '../../utils/comms.js';
import SelectPopover from './SelectPopover.jsx';

export default function CommsChannelSelect({
  type = 'intercom',
  value = '',
  commsConfig,
  onChange,
  onCreateChannel = null,
  disabled = false,
  placeholder = '—',
  size = 'sm',
  className = ''
}) {
  const { t } = useLang();

  const options = useMemo(() => {
    const dir = getCommsChannelList(commsConfig, type);
    const list = [
      { value: '', label: '—' },
      ...dir.map((item) => ({
        value: item.formatted,
        label: item.formatted
      }))
    ];
    const cleanVal = String(value || '').trim();
    if (
      cleanVal &&
      !list.some((opt) => opt.value.toLowerCase() === cleanVal.toLowerCase())
    ) {
      list.push({ value: cleanVal, label: cleanVal });
    }
    return list;
  }, [commsConfig, type, value]);

  // Match case-insensitively so legacy/custom values still highlight cleanly
  const resolvedValue = useMemo(() => {
    const cleanVal = String(value || '').trim();
    if (!cleanVal) return '';
    const match = options.find((opt) => opt.value.toLowerCase() === cleanVal.toLowerCase());
    return match ? match.value : cleanVal;
  }, [options, value]);

  return (
    <SelectPopover
      searchable
      searchPlaceholder={t('settings.searchOrCreateChannel')}
      createOptionLabel={t('settings.createChannelLabel')}
      onCreateOption={
        !disabled && onCreateChannel ? (text) => onCreateChannel(text) : null
      }
      size={size}
      disabled={disabled}
      placeholder={placeholder}
      value={resolvedValue}
      onChange={onChange}
      options={options}
      className={className}
    />
  );
}
