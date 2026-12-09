exports.USER_PUBLIC_COLUMNS = "id,email,name,status,role";

exports.fromRow = (row) => {
  if (!row) {
    return null;
  }

  return {
    _id: row.id,
    email: row.email,
    name: row.name,
    password: row.password_hash,
    resetPasswordToken: row.reset_password_token,
    resetPasswordExpires: row.reset_password_expires,
    status: row.status,
    role: row.role,
  };
};
