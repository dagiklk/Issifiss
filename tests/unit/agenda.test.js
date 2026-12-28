import test from "node:test";
import assert from "node:assert/strict";
import { generarSlots, seSolapaConOcupadas, slotsForDia, toUiCita } from "../../src/lib/clinicData.js";
import { fechaEnMadrid, horaEnMadrid, zonedTimeToUtc } from "../../src/utils/dateHelpers.js";

test("los huecos respetan la duración y no se salen de la franja", () => {
  assert.deepEqual(generarSlots("09:00", "11:30", 60), ["09:00", "10:00"]);
  assert.deepEqual(generarSlots("09:00", "10:00", 20), ["09:00", "09:20", "09:40"]);
  assert.deepEqual(generarSlots("09:00", "09:30", 60), []);
});

test("dos franjas que se pisan no repiten horas", () => {
  const f = (a, b) => ({ dia_semana: 1, hora_inicio: a, hora_fin: b });
  assert.deepEqual(slotsForDia([f("09:00:00", "11:00:00"), f("10:00:00", "12:00:00")], 1, 60), ["09:00", "10:00", "11:00"]);
  assert.deepEqual(slotsForDia([f("09:00:00", "11:00:00")], 2, 60), []);
  assert.deepEqual(slotsForDia(null, 1, 60), []);
});

test("una cita larga ocupa también los huecos cortos de en medio", () => {
  const ocupadas = [{ inicio: 600, fin: 660 }]; // 10:00-11:00
  assert.equal(seSolapaConOcupadas(ocupadas, "10:20", 20), true);
  assert.equal(seSolapaConOcupadas(ocupadas, "09:30", 60), true);
  assert.equal(seSolapaConOcupadas(ocupadas, "11:00", 20), false);
  assert.equal(seSolapaConOcupadas(ocupadas, "09:40", 20), false);
});

test("las horas de Madrid se guardan bien en invierno, en verano y al cambiar la hora", () => {
  assert.equal(zonedTimeToUtc("2027-01-12", "10:00").toISOString(), "2027-01-12T09:00:00.000Z");
  assert.equal(zonedTimeToUtc("2027-07-12", "10:00").toISOString(), "2027-07-12T08:00:00.000Z");
  assert.equal(zonedTimeToUtc("2027-03-28", "09:00").toISOString(), "2027-03-28T07:00:00.000Z");
  assert.equal(zonedTimeToUtc("2027-10-31", "09:00").toISOString(), "2027-10-31T08:00:00.000Z");
});

test("el panel enseña la hora de la clínica aunque el dispositivo esté en otra zona", () => {
  // Se ejecuta también con TZ=America/New_York (ver "test" en package.json).
  const cita = toUiCita({
    id: "1",
    fecha_hora_inicio: "2027-01-12T23:30:00Z",
    fecha_hora_fin: "2027-01-13T00:30:00Z",
    estado: "confirmada",
  });
  assert.equal(cita.fecha, "2027-01-13");
  assert.equal(cita.horaInicio, "00:30");
  assert.equal(cita.horaFin, "01:30");
  assert.equal(cita.duracionMin, 60);
  const ida = zonedTimeToUtc("2027-08-03", "17:20");
  assert.equal(`${fechaEnMadrid(ida)} ${horaEnMadrid(ida)}`, "2027-08-03 17:20");
});
