import assert from "node:assert/strict";
import test from "node:test";

import { can, INSTITUTE_ROLES, isSuperAdmin, needsAdminCode, roleLabel, ROLE_PERMISSIONS, STAFF_ROLES_GRANTABLE } from "./rbac";

test("a missing role can do nothing", () => {
  assert.equal(can(null, "students:read"), false);
  assert.equal(can(undefined, "students:read"), false);
});

test("principals have every institute permission but never platform:manage", () => {
  assert.equal(can("principal", "fees:manage"), true);
  assert.equal(can("principal", "platform:manage"), false);
});

test("accountants handle money but cannot mark attendance or edit exams", () => {
  assert.equal(can("accountant", "fees:collect"), true);
  assert.equal(can("accountant", "attendance:write"), false);
  assert.equal(can("accountant", "exams:write"), false);
});

test("teachers mark attendance but cannot touch fees", () => {
  assert.equal(can("teacher", "attendance:write"), true);
  assert.equal(can("teacher", "fees:read"), false);
});

test("students and guardians can only read their own record", () => {
  for (const role of ["student", "guardian"] as const) {
    assert.deepEqual(ROLE_PERMISSIONS[role], ["self:read"]);
  }
});

test("every institute role has a permission list", () => {
  for (const role of INSTITUTE_ROLES) assert.ok(ROLE_PERMISSIONS[role].length > 0, role);
});

test("only the platform role 'admin' is a super admin", () => {
  assert.equal(isSuperAdmin("admin"), true);
  assert.equal(isSuperAdmin("user"), false);
  assert.equal(isSuperAdmin(null), false);
});

test("admins and institute heads must confirm an emailed code, teachers need not", () => {
  assert.equal(needsAdminCode("admin", []), true);
  assert.equal(needsAdminCode("user", ["principal"]), true);
  assert.equal(needsAdminCode("user", ["institute_admin"]), true);
  assert.equal(needsAdminCode("user", ["teacher"]), false);
});

test("the principal is called Muhtamim only in madrasahs", () => {
  assert.equal(roleLabel("principal", "qawmi"), "Muhtamim");
  assert.equal(roleLabel("principal", "school"), "Principal");
  assert.equal(roleLabel("teacher", "qawmi"), "Teacher / Ustad");
});

test("institute admins cannot create other institute admins, and teachers grant nothing", () => {
  assert.equal(STAFF_ROLES_GRANTABLE.institute_admin?.includes("institute_admin"), false);
  assert.equal(STAFF_ROLES_GRANTABLE.teacher, undefined);
});
