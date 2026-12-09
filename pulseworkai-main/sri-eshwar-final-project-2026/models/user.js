const { getSupabase } = require("../db/db");

function mapUser(row, includePassword = false) {
  if (!row) return null;
  const mapped = {
    _id: row.id,
    id: row.id,
    email: row.email,
    name: row.name,
    status: row.status,
    role: row.role,
    createdAt: row.created_at,
  };
  if (includePassword) {
    mapped.password = row.password;
  }
  return mapped;
}

exports.findByEmail = async (email) => {
  const { data, error } = await getSupabase()
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle();
  if (error) throw error;
  return mapUser(data, true);
};

exports.findById = async (id) => {
  const { data, error } = await getSupabase()
    .from("users")
    .select("id, email, name, status, role, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return mapUser(data);
};

exports.createUser = async ({ email, name, password, role = "user" }) => {
  const { data, error } = await getSupabase()
    .from("users")
    .insert({ email, name, password, role })
    .select("id, email, name, status, role, created_at")
    .single();
  if (error) throw error;
  return mapUser(data);
};

exports.updateNameById = async (id, name) => {
  const { data, error } = await getSupabase()
    .from("users")
    .update({ name })
    .eq("id", id)
    .select("id, email, name, status, role, created_at")
    .single();
  if (error) throw error;
  return mapUser(data);
};

exports.findAllMembers = async () => {
  const { data, error } = await getSupabase()
    .from("users")
    .select("id, email, name, status, role, created_at")
    .eq("role", "user")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((row) => mapUser(row));
};

exports.toggleStatus = async (id) => {
  const existing = await exports.findById(id);
  if (!existing) return null;

  const { data, error } = await getSupabase()
    .from("users")
    .update({ status: !existing.status })
    .eq("id", id)
    .select("id, email, name, status, role, created_at")
    .single();
  if (error) throw error;
  return mapUser(data);
};

exports.deleteById = async (id) => {
  const { data, error } = await getSupabase()
    .from("users")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return data ? { _id: data.id, id: data.id } : null;
};
