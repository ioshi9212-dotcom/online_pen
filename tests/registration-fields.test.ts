import assert from "node:assert/strict";
import test from "node:test";
import { invalidRegistrationField } from "../lib/registrationFields";

const valid = { firstName:"Мария", lastName:"Иванова", phone:"+7 (999) 123-45-67", birthDate:"1999-06-01" };

test("registration reveals exactly the invalid field, not a generic error", () => {
  assert.equal(invalidRegistrationField(valid), null);
  assert.equal(invalidRegistrationField({ ...valid, firstName:"  " }), "firstName");
  assert.equal(invalidRegistrationField({ ...valid, lastName:" " }), "lastName");
  assert.equal(invalidRegistrationField({ ...valid, phone:"1234" }), "phone");
  assert.equal(invalidRegistrationField({ ...valid, birthDate:"" }), "birthDate");
  assert.equal(invalidRegistrationField({ ...valid, birthDate:"1999-02-30" }), "birthDate");
  assert.equal(invalidRegistrationField({ ...valid, birthDate:"3000-01-01" }), "birthDate");
});

test("Russian mobile formats stay accepted", () => {
  for (const phone of ["+7 (999) 123-45-67", "89991234567", "9991234567", "79991234567"]) {
    assert.equal(invalidRegistrationField({ ...valid, phone }), null);
  }
});
