// src/components/CustomControls.tsx - Controles minimalistas (Select e Checkbox)
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Check, Search } from 'lucide-react';

export interface SelectOption {
  value: string | number;
  label: string;
  icon?: React.ReactNode;
}

interface CustomSelectProps {
  options: SelectOption[];
  value: string | number;
  onChange: (value: any) => void;
  placeholder?: string;
  className?: string;
  icon?: React.ReactNode;
  align?: 'left' | 'right' | 'auto';
}

export function CustomSelect({
  options,
  value,
  onChange,
  placeholder = 'Selecione...',
  className = '',
  icon,
  align = 'auto',
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [dropdownStyle, setDropdownStyle] = useState<React.CSSProperties>({});

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        buttonRef.current &&
        !buttonRef.current.contains(target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !buttonRef.current) return;

    const updatePosition = () => {
      if (!buttonRef.current) return;
      const rect = buttonRef.current.getBoundingClientRect();
      const menuWidth = Math.max(rect.width, 210);
      const menuMaxHeight = 280;
      const viewportHeight = window.innerHeight;
      const viewportWidth = window.innerWidth;

      const spaceBelow = viewportHeight - rect.bottom;
      const openUpward = spaceBelow < menuMaxHeight && rect.top > menuMaxHeight;

      let left = align === 'right' ? rect.right - menuWidth : rect.left;
      if (align === 'auto') {
        if (left + menuWidth > viewportWidth - 12) {
          left = viewportWidth - menuWidth - 12;
        }
        if (left < 12) {
          left = 12;
        }
      }

      setDropdownStyle({
        position: 'fixed',
        top: openUpward ? undefined : `${rect.bottom + 6}px`,
        bottom: openUpward ? `${viewportHeight - rect.top + 6}px` : undefined,
        left: `${left}px`,
        width: `${menuWidth}px`,
        zIndex: 99999,
      });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen, align]);

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchTerm.toLowerCase().trim())
  );

  return (
    <div className={`relative inline-block text-left ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-[#0c0c0e] hover:bg-[#131316] border border-white/[0.08] hover:border-white/[0.16] rounded-none px-3 py-2 text-xs font-medium text-zinc-200 flex items-center justify-between gap-2.5 transition-colors cursor-pointer whitespace-nowrap"
      >
        <div className="flex items-center gap-2 truncate">
          {icon && <span className="text-zinc-500 shrink-0">{icon}</span>}
          <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-500 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-white' : ''
          }`}
        />
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            style={dropdownStyle}
            className="bg-[#09090b]/96 backdrop-blur-xl border border-white/[0.1] rounded-none py-1.5 shadow-2xl shadow-black/60"
          >
            {options.length > 8 && (
              <div className="px-2 pb-1.5 mb-1 border-b border-white/[0.07]">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filtrar..."
                    className="w-full bg-[#050506] border border-white/[0.08] rounded-none pl-8 pr-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500 focus:border-white/25 transition-colors"
                    autoFocus
                  />
                </div>
              </div>
            )}

            <div className="max-h-60 overflow-y-auto custom-scrollbar px-1 space-y-0.5">
              {filteredOptions.length === 0 ? (
                <div className="px-3 py-2 text-xs text-zinc-500 text-center">
                  Nenhuma opção encontrada
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = String(opt.value) === String(value);
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setIsOpen(false);
                        setSearchTerm('');
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-none text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-white/[0.08] text-white font-medium'
                          : 'text-zinc-300 hover:bg-white/[0.04] hover:text-white'
                      }`}
                    >
                      <span className="truncate flex items-center gap-2">
                        {opt.icon}
                        {opt.label}
                      </span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#ff4d47] shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

interface CustomCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  className?: string;
}

export function CustomCheckbox({
  checked,
  onChange,
  label,
  className = '',
}: CustomCheckboxProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 text-xs font-medium text-zinc-300 hover:text-white cursor-pointer select-none px-1 py-1.5 bg-transparent border-b border-transparent hover:border-white/[0.2] transition-colors whitespace-nowrap ${className}`}
    >
      <div
        className={`w-3.5 h-3.5 rounded-none flex items-center justify-center transition-colors border ${
          checked
            ? 'bg-[#e10600] border-[#e10600] text-white'
            : 'bg-transparent border-white/[0.22] text-transparent'
        }`}
      >
        <Check className={`w-2.5 h-2.5 stroke-[3] ${checked ? 'opacity-100' : 'opacity-0'}`} />
      </div>
      {label && <span>{label}</span>}
    </button>
  );
}
