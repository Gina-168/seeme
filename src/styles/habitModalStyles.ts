/** Portaled modals live on document.body — inject with body-scoped animal-island styles. */
const PORTAL_MODAL =
	'body .htt-habit-management-modal, body .htt-habit-edit-modal, body .htt-habit-numeric-modal, body .htt-finance-modal, body .htt-finance-list-modal, body .htt-task-modal';

export const HABIT_MODAL_CSS = `
${PORTAL_MODAL} [class*="animal-header"] {
  justify-content: center !important;
}

${PORTAL_MODAL} [class*="animal-title"] {
  width: 100% !important;
  text-align: center !important;
  display: flex !important;
  justify-content: center !important;
}

body .htt-modal-title-centered [class*="animal-header"] {
  justify-content: center !important;
}

body .htt-modal-title-centered [class*="animal-title"] {
  width: 100% !important;
  text-align: center !important;
  display: flex !important;
  justify-content: center !important;
}

${PORTAL_MODAL} [class*="animal-body"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  padding-left: 20px;
  padding-right: 20px;
}

${PORTAL_MODAL} [class*="animal-footer"] {
  display: flex !important;
  justify-content: center !important;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  padding-left: 20px;
  padding-right: 20px;
}

body .htt-habit-management-list-modal,
body [class*="animal-mask"] .htt-habit-management-list-modal {
  width: 520px !important;
  max-width: min(520px, calc(100vw - 32px)) !important;
  min-width: 0 !important;
  flex: 0 0 auto !important;
  box-sizing: border-box !important;
  overflow: hidden;
}

body .htt-habit-management-list-modal [class*="modalClipped"] {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
  padding-left: 24px !important;
  padding-right: 24px !important;
  padding-top: 36px !important;
  padding-bottom: 24px !important;
}

body .htt-habit-management-list-modal [class*="animal-body"] {
  align-items: stretch !important;
  min-width: 0 !important;
  width: 100% !important;
  box-sizing: border-box !important;
  padding-left: 16px !important;
  padding-right: 16px !important;
}

body .htt-habit-management-list-modal [class*="animal-title"] {
  font-size: 22px !important;
  text-align: center !important;
}

body .htt-habit-management-list-modal .htt-habit-modal-body {
  width: 100% !important;
  min-width: 0 !important;
  margin: 0 auto;
}

body .htt-habit-management-list-modal .htt-habit-modal-list {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
  max-height: 360px;
  overflow-y: auto;
}

body .htt-habit-management-list-modal .htt-habit-modal-item {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px dashed var(--animal-border-color-light, #e8e2d6);
}

body .htt-habit-management-list-modal .htt-habit-modal-item:last-child {
  border-bottom: none;
}

body .htt-habit-management-list-modal .htt-habit-modal-item-label {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: baseline;
  gap: 0;
  overflow: hidden;
}

body .htt-habit-management-list-modal .htt-habit-modal-item-title {
  flex-shrink: 0;
  font-size: 13px;
  font-weight: 700;
  color: var(--animal-text-color, #794f27);
  white-space: nowrap;
}

body .htt-habit-management-list-modal .htt-habit-modal-item-meta {
  flex-shrink: 1;
  min-width: 0;
  font-size: 12px;
  font-weight: 500;
  color: var(--animal-text-color-secondary, #9f927d);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

body .htt-habit-management-list-modal .htt-habit-modal-item-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

body .htt-habit-management-list-modal .htt-habit-modal-footer {
  width: 100%;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed var(--animal-border-color-light, #e8e2d6);
  display: flex;
  justify-content: center;
  gap: 8px;
}

/* ---- Shared edit / numeric form ---- */

body .htt-habit-management-modal .htt-habit-edit-form,
body .htt-habit-numeric-modal .htt-habit-edit-form,
body .htt-finance-modal .htt-habit-edit-form {
  width: min(320px, 100%);
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

body .htt-habit-management-modal .htt-habit-edit-form,
body .htt-finance-modal .htt-habit-edit-form {
  width: min(420px, 100%);
}

${PORTAL_MODAL} .htt-habit-edit-field {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 0;
}

${PORTAL_MODAL} .htt-habit-edit-field--full {
  width: 100%;
}

body .htt-habit-management-modal .htt-habit-edit-form-row,
body .htt-finance-modal .htt-habit-edit-form-row {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  position: relative;
  z-index: 1;
}

body .htt-habit-management-modal .htt-habit-edit-form-row .htt-habit-edit-field:first-child,
body .htt-finance-modal .htt-habit-edit-form-row .htt-habit-edit-field:first-child {
  z-index: 2;
}

body .htt-habit-management-modal .htt-habit-edit-form-row .htt-habit-edit-field,
body .htt-finance-modal .htt-habit-edit-form-row .htt-habit-edit-field {
  flex: 1;
  min-width: 0;
}

${PORTAL_MODAL} .htt-habit-edit-label {
  flex-shrink: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--animal-text-color-secondary, #9f927d);
  white-space: nowrap;
}

${PORTAL_MODAL} .htt-habit-edit-control {
  flex: 0 0 50%;
  width: 50%;
  max-width: 50%;
  min-width: 0;
}

body .htt-finance-modal [class*="animal-body"] {
  align-items: stretch;
}

body .htt-finance-modal .htt-finance-edit-form,
body .htt-habit-edit-modal .htt-finance-edit-form,
body .htt-habit-numeric-modal .htt-finance-edit-form {
  align-items: stretch;
}

body .htt-finance-modal .htt-habit-edit-field,
body .htt-habit-edit-modal .htt-habit-edit-field,
body .htt-habit-numeric-modal .htt-habit-edit-field {
  justify-content: flex-start;
}

body .htt-habit-edit-modal [class*="animal-body"],
body .htt-habit-numeric-modal [class*="animal-body"] {
  align-items: stretch;
}

body .htt-habit-edit-modal .htt-habit-edit-control--select {
  flex: 0 0 50%;
  width: 50%;
  max-width: 50%;
}

body .htt-habit-edit-modal .htt-nook-select {
  width: 100%;
}

body .htt-habit-edit-modal .htt-nook-select-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  box-sizing: border-box;
  padding: 4px 8px 4px 10px;
  border-radius: 999px;
  border: 1.5px solid var(--nook-app-border, #e8dfcc);
  background: var(--nook-app-surface, #ffffff);
  color: var(--nook-app-text-primary, #3a2e20);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  cursor: pointer;
}

body .htt-habit-edit-modal .htt-nook-select-trigger:hover,
body .htt-habit-edit-modal .htt-nook-select-trigger.is-open {
  border-color: var(--nook-app-border-focus, #c09c24);
  background: #fffef9;
  box-shadow: 0 2px 0 rgba(255, 255, 255, 0.7) inset;
}

body .htt-habit-edit-modal .htt-habit-edit-form-row {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  position: relative;
  z-index: 1;
}

body .htt-habit-edit-modal .htt-habit-edit-form-row .htt-habit-edit-field {
  flex: 1;
  min-width: 0;
}

body .htt-habit-edit-modal .htt-habit-edit-form-row .htt-habit-edit-field:first-child {
  z-index: 2;
}

body .htt-finance-modal .htt-habit-edit-control--calendar,
body .htt-finance-modal .htt-habit-edit-control--select,
body .htt-finance-modal .htt-habit-edit-control--input {
  flex: 0 0 50%;
  width: 50%;
  max-width: 50%;
}

${PORTAL_MODAL} .htt-habit-edit-control--input,
body .htt-habit-numeric-modal .htt-habit-edit-control--numeric,
body .htt-finance-modal .htt-habit-edit-control--select,
body .htt-finance-modal .htt-habit-edit-control--calendar {
  display: flex;
  align-items: center;
}

${PORTAL_MODAL} .htt-modal-value-input-host {
  width: 100%;
  min-width: 0;
  border: none;
  background: none;
  padding: 0;
  margin: 0;
  box-shadow: none;
}

${PORTAL_MODAL} .htt-modal-value-input {
  width: 100%;
  display: inline-flex;
}

${PORTAL_MODAL} .htt-modal-value-input input,
${PORTAL_MODAL} .htt-modal-value-input [class*='animal-input'] {
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  -webkit-appearance: none !important;
  appearance: none !important;
}

/* Inner native input only — outer wrapper keeps animal-island pill + shadow */
${PORTAL_MODAL} .htt-modal-value-input [class*='animal-input'] {
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  appearance: textfield;
  -moz-appearance: textfield;
  min-height: 0;
  padding: 0;
  width: 100%;
}

body .htt-finance-modal .htt-modal-value-input[class*='animal-wrapper'] {
  width: 100%;
  box-sizing: border-box;
}

${PORTAL_MODAL} input[type='number']::-webkit-outer-spin-button,
${PORTAL_MODAL} input[type='number']::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

${PORTAL_MODAL} .htt-modal-footer-center {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 8px;
  width: 100%;
}

body .htt-habit-management-modal .htt-nook-select,
body .htt-finance-modal .htt-nook-select,
body .htt-task-record-modal .htt-nook-select {
  width: 100%;
}

body .htt-habit-management-modal .htt-nook-select-trigger,
body .htt-finance-modal .htt-nook-select-trigger,
body .htt-task-record-modal .htt-nook-select-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  box-sizing: border-box;
  padding: 4px 8px 4px 10px;
  border-radius: 999px;
  border: 1.5px solid var(--nook-app-border, #e8dfcc);
  background: var(--nook-app-surface, #ffffff);
  color: var(--nook-app-text-primary, #3a2e20);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  cursor: pointer;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    box-shadow 0.12s ease;
}

body .htt-habit-management-modal .htt-nook-select-trigger:hover,
body .htt-habit-management-modal .htt-nook-select-trigger.is-open,
body .htt-finance-modal .htt-nook-select-trigger:hover,
body .htt-finance-modal .htt-nook-select-trigger.is-open,
body .htt-task-record-modal .htt-nook-select-trigger:hover,
body .htt-task-record-modal .htt-nook-select-trigger.is-open {
  border-color: var(--nook-app-border-focus, #c09c24);
  background: #fffef9;
  box-shadow: 0 2px 0 rgba(255, 255, 255, 0.7) inset;
}

body .htt-habit-management-modal .htt-nook-select-label,
body .htt-finance-modal .htt-nook-select-label,
body .htt-task-record-modal .htt-nook-select-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}

body .htt-habit-management-modal .htt-nook-select-chevron,
body .htt-finance-modal .htt-nook-select-chevron,
body .htt-task-record-modal .htt-nook-select-chevron {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--nook-app-text-secondary, rgba(147, 134, 102, 0.7));
  transition: transform 0.15s ease, color 0.15s ease;
}

body .htt-habit-management-modal .htt-nook-select-trigger.is-open .htt-nook-select-chevron,
body .htt-finance-modal .htt-nook-select-trigger.is-open .htt-nook-select-chevron,
body .htt-task-record-modal .htt-nook-select-trigger.is-open .htt-nook-select-chevron {
  transform: rotate(180deg);
  color: var(--color-interactive, #50b163);
}

body .htt-nook-select-menu {
  box-sizing: border-box;
  padding: 4px;
  border-radius: 14px;
  background: linear-gradient(180deg, #fffef9 0%, #f8f6ee 100%);
  border: 2px solid var(--nook-app-border, #e8dfcc);
  box-shadow:
    0 8px 24px rgba(114, 93, 66, 0.16),
    0 2px 0 rgba(255, 255, 255, 0.85) inset;
  max-height: 220px;
  overflow-y: auto;
  animation: htt-nook-select-in 0.14s ease-out;
}

@keyframes htt-nook-select-in {
  from {
    opacity: 0;
    transform: translateY(-3px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

body .htt-nook-select-item {
  display: block;
  width: 100%;
  padding: 6px 8px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--nook-app-text-primary, #3a2e20);
  font-size: 11px;
  font-weight: 500;
  text-align: left;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: background 0.1s ease, color 0.1s ease;
}

body .htt-nook-select-item:hover {
  background: var(--color-sub-interactive, #dbead8);
  color: #3d5c42;
}

body .htt-nook-select-item.is-selected {
  background: rgba(80, 177, 99, 0.18);
  color: #3d5c42;
  font-weight: 700;
}

/* ---- Finance calendar picker ---- */

body .htt-finance-modal .htt-nook-calendar-picker,
body .htt-task-record-modal .htt-nook-calendar-picker {
  width: 100%;
}

body .htt-finance-modal .htt-nook-calendar-trigger,
body .htt-task-record-modal .htt-nook-calendar-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  box-sizing: border-box;
  padding: 4px 8px 4px 10px;
  border-radius: 999px;
  border: 1.5px solid var(--nook-app-border, #e8dfcc);
  background: var(--nook-app-surface, #ffffff);
  color: var(--nook-app-text-primary, #3a2e20);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  cursor: pointer;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    box-shadow 0.12s ease;
}

body .htt-finance-modal .htt-nook-calendar-trigger:hover,
body .htt-finance-modal .htt-nook-calendar-trigger.is-open,
body .htt-task-record-modal .htt-nook-calendar-trigger:hover,
body .htt-task-record-modal .htt-nook-calendar-trigger.is-open {
  border-color: var(--nook-app-border-focus, #c09c24);
  background: #fffef9;
  box-shadow: 0 2px 0 rgba(255, 255, 255, 0.7) inset;
}

body .htt-finance-modal .htt-nook-calendar-label,
body .htt-task-record-modal .htt-nook-calendar-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}

body .htt-finance-modal .htt-nook-calendar-chevron,
body .htt-task-record-modal .htt-nook-calendar-chevron {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--nook-app-text-secondary, rgba(147, 134, 102, 0.7));
  transition: transform 0.15s ease, color 0.15s ease;
}

body .htt-finance-modal .htt-nook-calendar-trigger.is-open .htt-nook-calendar-chevron,
body .htt-task-record-modal .htt-nook-calendar-trigger.is-open .htt-nook-calendar-chevron {
  transform: rotate(180deg);
  color: var(--color-interactive, #50b163);
}

body .htt-task-table .htt-habit-edit-control--calendar {
  display: flex;
  align-items: center;
  width: auto;
  max-width: 100%;
  min-width: 0;
}

body .htt-task-table .htt-nook-calendar-picker {
  width: auto;
  max-width: 100%;
}

body .htt-task-table .htt-nook-calendar-trigger {
  width: auto;
  max-width: 100%;
}

body .htt-task-table .htt-nook-calendar-label {
  flex: 0 1 auto;
}

/* ---- Nook time picker ---- */

body .htt-task-record-modal .htt-nook-time-picker {
  width: 100%;
}

body .htt-task-record-modal .htt-nook-time-trigger {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  box-sizing: border-box;
  padding: 4px 6px 4px 8px;
  border-radius: 999px;
  border: 1.5px solid var(--nook-app-border, #e8dfcc);
  background: var(--nook-app-surface, #ffffff);
  color: var(--nook-app-text-primary, #3a2e20);
  font-size: var(--htt-task-modal-font-size, 12px);
  font-weight: 600;
  line-height: 1.3;
  cursor: pointer;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    box-shadow 0.12s ease;
}

body .htt-task-record-modal .htt-nook-time-trigger:hover,
body .htt-task-record-modal .htt-nook-time-trigger.is-open {
  border-color: var(--nook-app-border-focus, #c09c24);
  background: #fffef9;
  box-shadow: 0 2px 0 rgba(255, 255, 255, 0.7) inset;
}

body .htt-task-record-modal .htt-nook-time-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: center;
}

body .htt-task-record-modal .htt-nook-time-chevron {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--nook-app-text-secondary, rgba(147, 134, 102, 0.7));
  transition: transform 0.15s ease, color 0.15s ease;
}

body .htt-task-record-modal .htt-nook-time-trigger.is-open .htt-nook-time-chevron {
  transform: rotate(180deg);
  color: var(--color-interactive, #50b163);
}

body .htt-nook-time-popup {
  box-sizing: border-box;
  padding: 6px;
  border-radius: 14px;
  background: linear-gradient(180deg, #fffef9 0%, #f8f6ee 100%);
  border: 2px solid var(--nook-app-border, #e8dfcc);
  box-shadow:
    0 8px 24px rgba(114, 93, 66, 0.16),
    0 2px 0 rgba(255, 255, 255, 0.85) inset;
  animation: htt-nook-select-in 0.14s ease-out;
}

body .htt-nook-time-columns {
  display: flex;
  gap: 4px;
}

body .htt-nook-time-column {
  flex: 1 1 0;
  min-width: 0;
  height: 120px;
  overflow-y: auto;
  padding: 48px 0;
  box-sizing: border-box;
  scroll-snap-type: y mandatory;
  scrollbar-width: none;
  -ms-overflow-style: none;
}

body .htt-nook-time-column::-webkit-scrollbar {
  display: none;
}

body .htt-nook-time-item {
  display: block;
  width: 100%;
  height: 24px;
  line-height: 24px;
  padding: 0;
  margin: 0;
  border: none;
  border-radius: 0;
  background: none;
  box-shadow: none;
  outline: none;
  color: var(--nook-app-text-secondary, rgba(147, 134, 102, 0.65));
  font-size: 12px;
  font-weight: 400;
  text-align: center;
  cursor: pointer;
  scroll-snap-align: center;
  -webkit-appearance: none;
  appearance: none;
  transition: color 0.1s ease, font-weight 0.1s ease;
}

body .htt-nook-time-item:hover,
body .htt-nook-time-item:focus,
body .htt-nook-time-item:focus-visible,
body .htt-nook-time-item:active {
  background: none;
  box-shadow: none;
  outline: none;
  border: none;
}

body .htt-nook-time-item.is-selected {
  background: none;
  color: var(--nook-app-text-primary, #3a2e20);
  font-weight: 700;
  font-size: 13px;
}

body .htt-nook-calendar-popup {
  --htt-month-cell: 1.5rem;
  position: fixed !important;
  z-index: 10050;
  box-sizing: border-box;
  width: calc(var(--htt-month-cell) * 7 + 24px) !important;
  min-width: calc(var(--htt-month-cell) * 7 + 24px) !important;
  max-width: min(calc(var(--htt-month-cell) * 7 + 24px), calc(100vw - 16px)) !important;
  padding: 10px 12px 12px;
  border-radius: 14px;
  background: linear-gradient(180deg, #fffef9 0%, #f8f6ee 100%);
  border: 2px solid var(--nook-app-border, #e8dfcc);
  box-shadow:
    0 8px 24px rgba(114, 93, 66, 0.16),
    0 2px 0 rgba(255, 255, 255, 0.85) inset;
  animation: htt-nook-select-in 0.14s ease-out;
}

body #htt-floating-portal {
  position: fixed;
  inset: 0;
  z-index: 10040;
  pointer-events: none;
}

body #htt-floating-portal > * {
  pointer-events: auto;
}

body .htt-nook-calendar-popup .htt-period-picker-root {
  display: flex;
  justify-content: center;
  margin-bottom: 8px;
}

body .htt-nook-calendar-popup .htt-month-view--picker {
  width: calc(var(--htt-month-cell) * 7);
  max-width: calc(var(--htt-month-cell) * 7);
  margin: 0 auto;
  flex: 0 0 auto;
}

body .htt-nook-calendar-popup .htt-month-view {
  width: calc(var(--htt-month-cell) * 7);
  max-width: calc(var(--htt-month-cell) * 7);
  overflow-x: hidden;
}

body .htt-nook-calendar-popup .htt-month-table {
  width: calc(var(--htt-month-cell) * 7);
  max-width: calc(var(--htt-month-cell) * 7);
}

/* ---- Finance list table ---- */

body .htt-finance-list-modal--centered-title [class*="animal-header"] {
  position: relative !important;
  justify-content: flex-end !important;
}

body .htt-finance-list-modal--centered-title [class*="animal-title"] {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;
  margin: 0 !important;
  text-align: center !important;
  justify-content: center !important;
  font-size: 18px !important;
  pointer-events: none;
}

body .htt-finance-record-modal.htt-compact-animal-modal [class*="animal-header"] {
  position: relative !important;
  justify-content: flex-end !important;
}

body .htt-finance-record-modal.htt-compact-animal-modal [class*="animal-title"] {
  position: absolute !important;
  left: 0 !important;
  right: 0 !important;
  width: 100% !important;
  margin: 0 !important;
  text-align: center !important;
  pointer-events: none;
}

body .htt-finance-list-modal,
body [class*="animal-mask"] .htt-finance-list-modal {
  width: 460px !important;
  max-width: min(460px, calc(100vw - 32px)) !important;
  min-width: 0 !important;
  flex: 0 0 auto !important;
  box-sizing: border-box !important;
}

body .htt-finance-list-modal [class*="modalClipped"] {
  padding-left: 16px !important;
  padding-right: 16px !important;
  padding-top: 28px !important;
  padding-bottom: 14px !important;
}

body .htt-finance-list-modal [class*="animal-body"] {
  align-items: center !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
}

body .htt-finance-table-toolbar {
  width: 352px;
  max-width: 100%;
  margin-bottom: 6px;
}

body .htt-finance-table-toolbar .htt-modal-value-input-host,
body .htt-finance-table-toolbar .htt-modal-value-input[class*="animal-wrapper"] {
  width: 100%;
  min-height: 24px !important;
  padding: 2px 8px !important;
  font-size: 10px !important;
  line-height: 1.2 !important;
  box-sizing: border-box;
}

body .htt-finance-table-toolbar .htt-modal-value-input input,
body .htt-finance-table-toolbar .htt-modal-value-input [class*="animal-input"] {
  font-size: 10px !important;
  line-height: 1.2 !important;
}

body .htt-finance-table-wrap {
  width: auto;
  max-width: 100%;
  --htt-finance-table-row-height: 26px;
  --htt-finance-table-head-height: 28px;
  max-height: calc(var(--htt-finance-table-head-height) + var(--htt-finance-table-row-height) * 5);
  overflow-x: auto;
  overflow-y: auto;
}

body .htt-finance-table-empty {
  padding: 14px 0;
  text-align: center;
  font-size: 11px;
  color: var(--animal-text-color-secondary, #9f927d);
}

body .htt-finance-list-modal .htt-finance-table {
  width: 352px !important;
  max-width: 100% !important;
  table-layout: fixed !important;
  border-collapse: collapse;
  font-size: 10px;
  line-height: 1.25;
}

body .htt-finance-list-modal .htt-finance-table th,
body .htt-finance-list-modal .htt-finance-table td {
  padding: 3px 2px !important;
  text-align: left;
  vertical-align: middle;
  border-bottom: 1px dashed var(--animal-border-color-light, #e8e2d6);
  box-sizing: border-box;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

body .htt-finance-list-modal .htt-finance-table th:nth-child(1),
body .htt-finance-list-modal .htt-finance-table td:nth-child(1),
body .htt-finance-list-modal .htt-finance-table th:nth-child(5),
body .htt-finance-list-modal .htt-finance-table td:nth-child(5) {
  width: 72px !important;
  max-width: 72px !important;
}

body .htt-finance-list-modal .htt-finance-table th:nth-child(2),
body .htt-finance-list-modal .htt-finance-table td:nth-child(2),
body .htt-finance-list-modal .htt-finance-table th:nth-child(3),
body .htt-finance-list-modal .htt-finance-table td:nth-child(3),
body .htt-finance-list-modal .htt-finance-table th:nth-child(4),
body .htt-finance-list-modal .htt-finance-table td:nth-child(4) {
  width: 48px !important;
  max-width: 48px !important;
}

body .htt-finance-list-modal .htt-finance-table th:nth-child(6),
body .htt-finance-list-modal .htt-finance-table td:nth-child(6) {
  width: 88px !important;
  max-width: 88px !important;
}

body .htt-finance-list-modal .htt-finance-table th {
  font-weight: 700;
  color: var(--animal-text-color, #794f27);
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f7f3df;
}

body .htt-finance-list-modal .htt-finance-table td {
  color: var(--animal-text-color-secondary, #9f927d);
}

body .htt-finance-list-modal .htt-finance-table .htt-finance-table-col-amount {
  font-variant-numeric: tabular-nums;
  text-align: left;
}

body .htt-finance-list-modal .htt-finance-table th:nth-child(4) {
  text-align: left;
}

body .htt-finance-list-modal .htt-finance-table th.htt-finance-table-actions-head {
  text-align: center !important;
}

body .htt-finance-list-modal .htt-finance-table tbody tr:hover,
body .htt-finance-list-modal .htt-finance-table tbody tr:hover td {
  background: transparent !important;
}

body .htt-finance-table-actions-head {
  padding: 2px 0 3px !important;
  vertical-align: bottom;
  text-align: center !important;
}

body .htt-finance-table-no-match {
  text-align: center;
  padding: 10px 4px !important;
  color: var(--animal-text-color-secondary, #9f927d);
}

body .htt-finance-list-modal .htt-finance-table-actions {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 2px 1px !important;
  overflow: visible;
  white-space: nowrap;
}

body .htt-finance-list-modal .htt-finance-table-actions [class*="animal-btn"] {
  min-height: 20px !important;
  padding: 0 5px !important;
  font-size: 9px !important;
  line-height: 1.15 !important;
  flex: 1 1 auto;
  min-width: 0;
  box-sizing: border-box;
}

body .htt-finance-amount-expense {
  color: #c45c5c;
  font-variant-numeric: tabular-nums;
}

body .htt-finance-amount-income {
  color: #50b163;
  font-variant-numeric: tabular-nums;
}

body .htt-finance-table-footer {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px dashed var(--animal-border-color-light, #e8e2d6);
}

body .htt-finance-table-footer [class*="animal-btn"] {
  min-height: 24px !important;
  padding: 2px 10px !important;
  font-size: 10px !important;
  line-height: 1.2 !important;
}

/* ---- Compact animal modal (finance record + habit) ---- */

body .htt-compact-animal-modal [class*="animal-header"] {
  justify-content: center !important;
}

body .htt-compact-animal-modal [class*="animal-title"] {
  width: 100% !important;
  text-align: center !important;
  display: block !important;
  font-size: 22px !important;
}

body .htt-compact-animal-modal .htt-modal-value-input-host {
  width: 100%;
  min-width: 0;
  border: none;
  background: none;
  padding: 0;
  margin: 0;
  box-shadow: none;
}

body .htt-compact-animal-modal .htt-modal-value-input[class*="animal-wrapper"] {
  width: 100%;
  box-sizing: border-box;
  display: inline-flex;
}

body .htt-compact-animal-modal .htt-modal-value-input input,
body .htt-compact-animal-modal .htt-modal-value-input [class*="animal-input"] {
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  outline: none !important;
  -webkit-appearance: none !important;
  appearance: none !important;
  padding: 0 !important;
  margin: 0 !important;
  border-radius: 0 !important;
  min-height: 0 !important;
  height: auto !important;
  width: 100% !important;
  flex: 1;
  font: inherit;
  color: inherit;
}

body .htt-compact-animal-modal,
body [class*="animal-mask"] .htt-compact-animal-modal {
  width: 350px !important;
  max-width: min(350px, calc(100vw - 32px)) !important;
  min-width: 0 !important;
  flex: 0 0 auto !important;
  box-sizing: border-box !important;
  overflow: hidden;
}

body .htt-compact-animal-modal [class*="modalClipped"] {
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
  padding-left: 16px !important;
  padding-right: 16px !important;
  padding-top: 36px !important;
  padding-bottom: 24px !important;
}

body .htt-compact-animal-modal [class*="animal-body"] {
  align-items: center !important;
  min-width: 0 !important;
  width: 100% !important;
  box-sizing: border-box !important;
  padding-left: 12px !important;
  padding-right: 12px !important;
}

body .htt-compact-animal-modal [class*="animal-footer"] {
  padding-left: 12px !important;
  padding-right: 12px !important;
}

body .htt-compact-animal-modal .htt-habit-edit-form,
body .htt-compact-animal-modal .htt-finance-edit-form {
  width: 100% !important;
  max-width: 228px !important;
  min-width: 0 !important;
  margin: 0 auto;
  align-items: stretch;
  align-self: center;
  gap: 6px;
}

body .htt-compact-animal-modal .htt-habit-modal-body {
  width: 100% !important;
  min-width: 0 !important;
  margin: 0 auto;
  align-self: center;
}

body .htt-compact-animal-modal .htt-habit-edit-label {
  font-size: var(--animal-font-size-sm, 12px);
  font-weight: 500;
  line-height: var(--animal-line-height-base, 1.5);
  letter-spacing: 0.01em;
}

body .htt-compact-animal-modal .htt-habit-edit-field {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

body .htt-compact-animal-modal .htt-habit-edit-form-row {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  width: 100%;
  min-width: 0;
}

body .htt-compact-animal-modal .htt-habit-edit-form-row .htt-habit-edit-field {
  flex: 1 1 0;
  min-width: 0;
  justify-content: flex-start;
}

body .htt-compact-animal-modal .htt-habit-edit-field--full .htt-habit-edit-control--calendar,
body .htt-compact-animal-modal .htt-habit-edit-field--full .htt-habit-edit-control--select,
body .htt-compact-animal-modal .htt-habit-edit-field--full .htt-habit-edit-control--input,
body .htt-compact-animal-modal .htt-habit-edit-field--full .htt-habit-edit-control--numeric {
  flex: 0 0 30%;
  width: 30%;
  max-width: 30%;
  min-width: 0;
}

body .htt-compact-animal-modal .htt-habit-edit-field--full .htt-habit-edit-control--calendar {
  flex: 1 1 auto;
  width: auto;
  max-width: none;
  min-width: 0;
}

body .htt-compact-animal-modal .htt-habit-edit-form-row .htt-habit-edit-control--select,
body .htt-compact-animal-modal .htt-habit-edit-form-row .htt-habit-edit-control--input {
  flex: 1 1 0;
  width: auto;
  max-width: none;
  min-width: 0;
}

/* ---- Finance record modal — row-specific layout ---- */

/* 类别 + 金额：同一行紧凑排列，金额紧靠类别输入框 */
body .htt-compact-animal-modal.htt-finance-record-modal .htt-finance-category-amount-row,
body .htt-finance-record-modal .htt-finance-category-amount-row {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  width: 100%;
}

/* ---- Finance record modal — tighter form ---- */

body .htt-finance-record-modal.htt-compact-animal-modal [class*="animal-title"] {
  font-size: 18px !important;
}

body .htt-finance-record-modal.htt-compact-animal-modal [class*="modalClipped"] {
  padding-left: 12px !important;
  padding-right: 12px !important;
  padding-top: 28px !important;
  padding-bottom: 14px !important;
}

body .htt-finance-record-modal.htt-compact-animal-modal [class*="animal-body"] {
  padding-left: 8px !important;
  padding-right: 8px !important;
}

body .htt-finance-record-modal.htt-compact-animal-modal [class*="animal-footer"] {
  padding-left: 8px !important;
  padding-right: 8px !important;
  padding-top: 6px !important;
  padding-bottom: 10px !important;
}

body .htt-finance-record-modal.htt-compact-animal-modal .htt-finance-edit-form {
  gap: 4px;
}

body .htt-finance-record-modal.htt-compact-animal-modal .htt-habit-edit-label {
  font-size: 11px;
  line-height: 1.3;
}

body .htt-finance-record-modal.htt-compact-animal-modal .htt-habit-edit-field,
body .htt-finance-record-modal.htt-compact-animal-modal .htt-finance-category-amount-row {
  gap: 4px;
}

body .htt-finance-record-modal.htt-compact-animal-modal .htt-nook-select-trigger,
body .htt-finance-record-modal.htt-compact-animal-modal .htt-nook-calendar-trigger {
  padding: 2px 6px 2px 8px;
  font-size: 10px;
  line-height: 1.2;
}

body .htt-finance-record-modal.htt-compact-animal-modal .htt-modal-value-input[class*="animal-wrapper"] {
  min-height: 24px;
  padding: 2px 6px;
  font-size: 10px;
  line-height: 1.2;
}

body .htt-finance-record-modal.htt-compact-animal-modal .htt-modal-footer-center [class*="animal-btn"] {
  min-height: 24px !important;
  padding: 2px 10px !important;
  font-size: 10px !important;
  line-height: 1.2 !important;
}

body .htt-compact-animal-modal.htt-finance-record-modal .htt-finance-category-amount-row .htt-habit-edit-label:nth-of-type(2),
body .htt-finance-record-modal .htt-finance-category-amount-row .htt-habit-edit-label:nth-of-type(2) {
  margin-left: 2px;
}

body .htt-compact-animal-modal.htt-finance-record-modal .htt-finance-category-amount-row .htt-habit-edit-control--input,
body .htt-finance-record-modal .htt-finance-category-amount-row .htt-habit-edit-control--input {
  flex: 0 0 30%;
  width: 30%;
  max-width: 30%;
  min-width: 0;
}

body .htt-modal-title-with-icon {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  vertical-align: middle;
}

body .htt-modal-title-icon {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
  vertical-align: middle;
}

body .htt-modal-title-text {
  display: inline-flex;
  align-items: center;
  line-height: 1;
}

body .htt-task-record-modal,
body [class*="animal-mask"] .htt-task-record-modal {
  width: 520px !important;
  max-width: min(520px, calc(100vw - 32px)) !important;
  --htt-task-modal-font-size: 12px;
  --htt-task-input-width: 200px;
  font-size: var(--htt-task-modal-font-size);
}

body .htt-task-record-modal [class*="animal-body"] {
  align-items: center !important;
}

body .htt-task-record-modal .htt-task-edit-form {
  width: fit-content !important;
  max-width: 300px !important;
  min-width: 0 !important;
  margin: 0 auto;
  align-items: flex-start;
  align-self: center;
  gap: 6px;
}

body .htt-task-record-modal .htt-habit-edit-field,
body .htt-task-record-modal .htt-habit-edit-field--full {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-start;
  gap: 4px;
  width: auto;
  max-width: 100%;
  min-width: 0;
}

body .htt-task-record-modal .htt-habit-edit-label {
  flex: 0 0 auto;
  width: auto;
  font-size: var(--htt-task-modal-font-size);
  font-weight: 500;
  line-height: 1.5;
  letter-spacing: 0;
  white-space: nowrap;
}

body .htt-task-record-modal .htt-habit-edit-form-row {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-start;
  gap: 4px;
  width: auto;
  max-width: 100%;
  min-width: 0;
}

body .htt-task-record-modal .htt-habit-edit-control--select,
body .htt-task-record-modal .htt-habit-edit-control--calendar,
body .htt-task-record-modal .htt-habit-edit-control--time,
body .htt-task-record-modal .htt-habit-edit-control--input {
  display: flex;
  align-items: center;
  min-width: 0;
}

body .htt-task-record-modal .htt-habit-edit-field--full .htt-habit-edit-control--input {
  flex: 0 0 var(--htt-task-input-width);
  width: var(--htt-task-input-width);
  max-width: var(--htt-task-input-width);
}

body .htt-task-record-modal .htt-habit-edit-field--full .htt-habit-edit-control--select,
body .htt-task-record-modal .htt-task-meta-row .htt-habit-edit-control--select,
body .htt-task-record-modal .htt-task-time-row .htt-habit-edit-control--time {
  flex: 0 0 80px;
  width: 80px;
  max-width: 80px;
}

body .htt-task-record-modal .htt-habit-edit-field--full .htt-habit-edit-control--calendar,
body .htt-task-record-modal .htt-task-date-row .htt-habit-edit-control--calendar {
  flex: 0 0 140px;
  width: 140px;
  max-width: 140px;
}

body .htt-task-record-modal .htt-task-date-row .htt-task-date-field-body {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
  min-width: 0;
}

body .htt-task-record-modal .htt-task-date-field-body .htt-habit-edit-control--calendar {
  flex: 0 0 140px;
  width: 140px;
  max-width: 140px;
  min-width: 140px;
}

body .htt-task-record-modal .htt-task-allday-check {
  flex-shrink: 0;
  white-space: nowrap;
}

body .htt-task-record-modal .htt-nook-calendar-trigger,
body .htt-task-record-modal .htt-nook-select-trigger {
  font-size: var(--htt-task-modal-font-size, 12px);
}

body .htt-task-table .htt-nook-calendar-trigger {
  font-size: 11px;
}

body .htt-task-record-modal .htt-modal-value-input input,
body .htt-task-record-modal .htt-modal-value-input [class*="animal-input"],
body .htt-task-record-modal [class*="animal-checkbox"] {
  font-size: var(--htt-task-modal-font-size) !important;
}

body .htt-task-record-modal .htt-modal-value-input[class*="animal-wrapper"] {
  width: 100%;
  box-sizing: border-box;
}

body .htt-task-record-modal .htt-task-meta-row .htt-habit-edit-label:nth-of-type(2) {
  margin-left: 8px;
}

body .htt-task-record-modal .htt-task-time-row .htt-habit-edit-label:nth-of-type(2) {
  margin-left: 8px;
}
`;
