// @ts-check
/**
 * forms.js – Feldbeschreibungen (FieldSpec) aller Bearbeiten-Dialoge an einer Stelle.
 *
 * So bleiben die Views kurz, und neue Felder werden nur hier ergänzt (+ Texte in i18n).
 *
 * Abhängigkeiten: ui.js (enumOptions), enums.js.
 * Verwendet von: AppsView, DevicesView, SubscriptionsView.
 */
import { ENUMS } from '../models/enums.js';
import { enumOptions, t } from './components/ui.js';

/** @typedef {import('./components/Modal.js').FieldSpec} FieldSpec */

/**
 * App-Formular.
 * @param {{value:string, label:string}[]} categoryOptions
 * @returns {FieldSpec[]}
 */
export function appFields(categoryOptions) {
  return [
    { path: 'name', label: 'field.app.name', type: 'text', required: true, info: 'info.app.name' },
    { path: 'categoryId', label: 'field.app.category', type: 'select', options: categoryOptions, info: 'info.app.category' },
    { path: 'platform', label: 'field.app.platform', type: 'select', options: enumOptions('platform', ENUMS.platform) },
    { path: 'status', label: 'field.app.status', type: 'select', options: enumOptions('appStatus', ENUMS.appStatus), info: 'info.app.status' },
    { path: 'costType', label: 'field.app.costType', type: 'select', options: enumOptions('costType', ENUMS.costType), info: 'info.app.costType' },
    { path: 'hasLogin', label: 'field.app.hasLogin', type: 'checkbox', info: 'info.app.hasLogin' },
    { path: 'privacyLevel', label: 'field.app.privacyLevel', type: 'select', options: enumOptions('privacyLevel', ENUMS.privacyLevel), info: 'info.app.privacy' },
    { path: 'privacyNote', label: 'field.app.privacyNote', type: 'text' },
    { path: 'minOs.android', label: 'field.app.minAndroid', type: 'text', placeholder: 'ph.minAndroid', info: 'info.app.minOs' },
    { path: 'minOs.ios', label: 'field.app.minIos', type: 'text', placeholder: 'ph.minIos' },
    { path: 'note', label: 'field.app.note', type: 'textarea' },
  ];
}

/** Geräte-spezifische Angaben einer App. @returns {FieldSpec[]} */
export function deviceAppFields() {
  return [
    { path: 'wanted', label: 'field.da.wanted', type: 'checkbox', info: 'info.da.wanted' },
    { path: 'status', label: 'field.da.status', type: 'select', options: [{ value: '', label: t('field.da.statusGlobal') }, ...enumOptions('appStatus', ENUMS.appStatus)] },
    { path: 'installed', label: 'field.da.installed', type: 'select', options: enumOptions('installed', ENUMS.installed), info: 'info.da.installed' },
    { path: 'performance', label: 'field.da.performance', type: 'select', options: enumOptions('performance', ENUMS.performance), info: 'info.da.performance' },
    { path: 'perfNote', label: 'field.da.perfNote', type: 'textarea', placeholder: 'ph.perfNote' },
    { path: 'sizeMb', label: 'field.da.sizeMb', type: 'number', info: 'info.da.sizeMb' },
  ];
}

/**
 * Abo-Formular.
 * @param {{value:string, label:string}[]} appOptions
 * @returns {FieldSpec[]}
 */
export function subFields(appOptions) {
  return [
    { path: 'appId', label: 'field.sub.app', type: 'select', options: [{ value: '', label: '—' }, ...appOptions] },
    { path: 'label', label: 'field.sub.label', type: 'text', info: 'info.sub.label' },
    { path: 'amount', label: 'field.sub.amount', type: 'number', step: '0.01', info: 'info.sub.amount' },
    { path: 'currency', label: 'field.sub.currency', type: 'text' },
    { path: 'interval', label: 'field.sub.interval', type: 'select', options: enumOptions('interval', ENUMS.interval) },
    { path: 'debitDay', label: 'field.sub.debitDay', type: 'number', info: 'info.sub.debitDay' },
    { path: 'since', label: 'field.sub.since', type: 'date' },
    { path: 'renewsOn', label: 'field.sub.renewsOn', type: 'date', info: 'info.sub.renewsOn' },
    { path: 'cancelBy', label: 'field.sub.cancelBy', type: 'date' },
    { path: 'noticePeriod', label: 'field.sub.noticePeriod', type: 'text', placeholder: 'ph.noticePeriod' },
    { path: 'paymentMethod', label: 'field.sub.paymentMethod', type: 'text', placeholder: 'ph.paymentMethod' },
    { path: 'active', label: 'field.sub.active', type: 'checkbox' },
    { path: 'note', label: 'field.sub.note', type: 'textarea' },
  ];
}

/** Erinnerungsplan-Eintrag. @param {{value:string, label:string}[]} subOptions @returns {FieldSpec[]} */
export function reminderFields(subOptions) {
  const days = [0, 1, 2, 3, 4, 5, 6].map((d) => ({ value: String(d), label: t(`weekday.${d}`) }));
  return [
    { path: 'kind', label: 'field.rem.kind', type: 'select', options: enumOptions('reminderKind', ENUMS.reminderKind), info: 'info.rem.kind' },
    { path: 'weekday', label: 'field.rem.weekday', type: 'select', options: days },
    { path: 'time', label: 'field.rem.time', type: 'time' },
    { path: 'daysBefore', label: 'field.rem.daysBefore', type: 'number' },
    { path: 'subscriptionId', label: 'field.rem.sub', type: 'select', options: [{ value: '', label: t('field.rem.allSubs') }, ...subOptions] },
    { path: 'enabled', label: 'field.rem.enabled', type: 'checkbox' },
  ];
}

/** Gerät (Steckbrief komplett). @returns {FieldSpec[]} */
export function deviceFields() {
  const ram = enumOptions('cooling', ENUMS.cooling);
  return [
    { label: 'form.h.general', type: 'heading' },
    { path: 'name', label: 'field.device.name', type: 'text', required: true },
    { path: 'maker', label: 'field.device.maker', type: 'text' },
    { path: 'model', label: 'field.device.model', type: 'text' },
    { path: 'os', label: 'field.device.os', type: 'select', options: enumOptions('os', ENUMS.os) },
    { path: 'status', label: 'field.device.status', type: 'select', options: enumOptions('deviceStatus', ENUMS.deviceStatus) },
    { path: 'role', label: 'field.device.role', type: 'select', options: enumOptions('deviceRole', ENUMS.deviceRole), info: 'info.device.role' },
    { path: 'plannedRole', label: 'field.device.plannedRole', type: 'select', options: [{ value: '', label: '—' }, ...enumOptions('deviceRole', ENUMS.deviceRole)] },
    { path: 'note', label: 'field.device.note', type: 'textarea' },
    { label: 'form.h.specs', type: 'heading', info: 'info.device.specs' },
    { path: 'specs.chip', label: 'field.device.chip', type: 'text' },
    { path: 'specs.memoryType', label: 'field.device.memoryType', type: 'select', options: ENUMS.memoryType.map((v) => ({ value: v, label: v || '—' })), info: 'info.device.memoryType' },
    { path: 'specs.ipRatings', label: 'field.device.ip', type: 'list', placeholder: 'ph.ip', info: 'info.device.ip' },
    { path: 'specs.ipNote', label: 'field.device.ipNote', type: 'text', placeholder: 'ph.ipNote' },
    { path: 'specs.port', label: 'field.device.port', type: 'text', placeholder: 'ph.port' },
    { path: 'specs.wiredW', label: 'field.device.wiredW', type: 'number' },
    { path: 'specs.wireless', label: 'field.device.wireless', type: 'checkbox' },
    { path: 'specs.wirelessW', label: 'field.device.wirelessW', type: 'number' },
    { path: 'specs.cooling', label: 'field.device.cooling', type: 'select', options: ram },
    { path: 'specs.headphoneJack', label: 'field.device.headphoneJack', type: 'tri' },
    { path: 'specs.price', label: 'field.device.price', type: 'number', step: '0.01' },
    { path: 'specs.priceNote', label: 'field.device.priceNote', type: 'text' },
    { path: 'specs.purchaseDate', label: 'field.device.purchaseDate', type: 'date' },
    { label: 'form.h.ram', type: 'heading', info: 'info.device.ram' },
    { path: 'ram.physicalGb', label: 'field.device.ramPhysical', type: 'number' },
    { path: 'ram.virtualAvailable', label: 'field.device.ramVirtualAvailable', type: 'checkbox', info: 'info.device.ramVirtual' },
    { path: 'ram.virtualStepsGb', label: 'field.device.ramVirtualSteps', type: 'list', placeholder: 'ph.ramSteps' },
    { path: 'ram.virtualCurrentGb', label: 'field.device.ramVirtualCurrent', type: 'number' },
    { path: 'ram.note', label: 'field.device.ramNote', type: 'text' },
    { label: 'form.h.storage', type: 'heading', info: 'info.device.storage' },
    { path: 'internal.totalGb', label: 'field.device.internalTotal', type: 'number', info: 'info.device.gb' },
    { path: 'internal.usedGb', label: 'field.device.internalUsed', type: 'number' },
    { path: 'internal.updatedOn', label: 'field.device.updatedOn', type: 'date' },
    { path: 'internal.note', label: 'field.device.internalNote', type: 'text' },
    { path: 'sdSlot.present', label: 'field.device.sdPresent', type: 'tri' },
    { path: 'sdSlot.maxGb', label: 'field.device.sdMax', type: 'number' },
    { label: 'form.h.battery', type: 'heading' },
    { path: 'battery.typicalMah', label: 'field.device.batteryTypical', type: 'number' },
    { path: 'battery.minMah', label: 'field.device.batteryMin', type: 'number', info: 'info.device.batteryMin' },
    { path: 'battery.healthPct', label: 'field.device.batteryHealth', type: 'number' },
    { path: 'charger.volt', label: 'field.device.chargerVolt', type: 'number', info: 'info.device.charger' },
    { path: 'charger.amp', label: 'field.device.chargerAmp', type: 'number' },
    { label: 'form.h.software', type: 'heading' },
    { path: 'software.osVersion', label: 'field.device.osVersion', type: 'text', placeholder: 'ph.osVersion' },
    { path: 'software.skin', label: 'field.device.skin', type: 'text', placeholder: 'ph.skin' },
    { path: 'software.skinVersion', label: 'field.device.skinVersion', type: 'text' },
    { path: 'software.patchDate', label: 'field.device.patchDate', type: 'date', info: 'info.device.patch' },
    { path: 'software.maxOsVersion', label: 'field.device.maxOsVersion', type: 'text', info: 'info.device.maxOs' },
    { path: 'software.updatesUntil', label: 'field.device.updatesUntil', type: 'date' },
    { path: 'software.receivesUpdates', label: 'field.device.receivesUpdates', type: 'tri' },
    { label: 'form.h.sim', type: 'heading', info: 'info.device.simCapacity' },
    { path: 'simCapacity.physical', label: 'field.device.simPhysical', type: 'number' },
    { path: 'simCapacity.esim', label: 'field.device.simEsim', type: 'number' },
    { label: 'form.h.backup', type: 'heading', info: 'info.device.backup' },
    { path: 'backupReminders.charge.on', label: 'field.device.remCharge', type: 'checkbox' },
    { path: 'backupReminders.charge.intervalDays', label: 'field.device.intervalDays', type: 'number' },
    { path: 'backupReminders.updates.on', label: 'field.device.remUpdates', type: 'checkbox' },
    { path: 'backupReminders.updates.intervalDays', label: 'field.device.intervalDays', type: 'number' },
  ];
}

/** Zusatzspeicher. @returns {FieldSpec[]} */
export function storageFields() {
  return [
    { path: 'label', label: 'field.sto.label', type: 'text', placeholder: 'ph.stoLabel' },
    { path: 'type', label: 'field.sto.type', type: 'select', options: enumOptions('storageType', ENUMS.storageType) },
    { path: 'maker', label: 'field.sto.maker', type: 'text', placeholder: 'ph.stoMaker' },
    { path: 'connector', label: 'field.sto.connector', type: 'text', placeholder: 'ph.stoConnector' },
    { path: 'totalGb', label: 'field.sto.totalGb', type: 'number', info: 'info.device.gb' },
    { path: 'usedGb', label: 'field.sto.usedGb', type: 'number' },
    { path: 'connected', label: 'field.sto.connected', type: 'checkbox' },
    { path: 'updatedOn', label: 'field.sto.updatedOn', type: 'date' },
  ];
}

/** SIM-Platz. @returns {FieldSpec[]} */
export function simFields() {
  return [
    { path: 'label', label: 'field.sim.label', type: 'text' },
    { path: 'kind', label: 'field.sim.kind', type: 'select', options: enumOptions('simKind', ENUMS.simKind) },
    { path: 'occupied', label: 'field.sim.occupied', type: 'checkbox' },
    { path: 'number', label: 'field.sim.number', type: 'text', placeholder: 'ph.phone', info: 'info.sim.number' },
    { path: 'carrier', label: 'field.sim.carrier', type: 'text' },
    { path: 'plan', label: 'field.sim.plan', type: 'select', options: enumOptions('simPlan', ENUMS.simPlan) },
    { path: 'services.voice', label: 'field.sim.voice', type: 'checkbox' },
    { path: 'services.sms', label: 'field.sim.sms', type: 'checkbox' },
    { path: 'services.data', label: 'field.sim.data', type: 'checkbox' },
    { path: 'services.dataGb', label: 'field.sim.dataGb', type: 'number' },
    { path: 'status', label: 'field.sim.status', type: 'select', options: enumOptions('simStatus', ENUMS.simStatus) },
    { path: 'monthlyCost', label: 'field.sim.monthlyCost', type: 'number', step: '0.01', info: 'info.sim.cost' },
    { path: 'keepAlive.on', label: 'field.sim.keepAlive', type: 'checkbox', info: 'info.sim.keepAlive' },
    { path: 'keepAlive.intervalDays', label: 'field.device.intervalDays', type: 'number' },
    { path: 'note', label: 'field.sim.note', type: 'textarea' },
  ];
}

/** Wiederherstellungs-Konto. @param {{value:string, label:string}[]} simOptions @returns {FieldSpec[]} */
export function recoveryFields(simOptions) {
  return [
    { path: 'service', label: 'field.rec.service', type: 'text', required: true, placeholder: 'ph.recService' },
    { path: 'accountLabel', label: 'field.rec.account', type: 'text', info: 'info.rec.noPasswords' },
    { path: 'simSlotId', label: 'field.rec.via', type: 'select', options: [{ value: '', label: t('field.rec.viaDevice') }, ...simOptions] },
    { path: 'note', label: 'field.rec.note', type: 'text' },
  ];
}
