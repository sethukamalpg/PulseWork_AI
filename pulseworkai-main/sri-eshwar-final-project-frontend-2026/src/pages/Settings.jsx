import React, { useEffect, useState } from "react";
import api from "../services/api";
import {
  Title,
  Muted,
  Card,
  Form,
  Field,
  Input,
  Button,
  ErrorText,
} from "../styles";

export default function Settings({ onUserUpdate }) {
  const [user, setUser] = useState({ name: "", email: "" });
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadUser() {
    setError("");
    try {
      const response = await api.get("/auth/me");
      const currentUser = response.data?.user || { name: "", email: "" };
      setUser(currentUser);
      setName(currentUser.name || "");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load profile");
    }
  }

  useEffect(() => {
    loadUser();
  }, []);

  async function save(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      const response = await api.patch("/auth/me", { name });
      const updatedUser = response.data?.user;
      if (updatedUser) {
        setUser(updatedUser);
        setName(updatedUser.name || "");
        if (onUserUpdate) {
          onUserUpdate(updatedUser);
        }
      }
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    }
  }

  return (
    <>
      <Title>Settings</Title>
      <Muted>Manage your basic profile details.</Muted>
      <Card style={{ marginTop: 20 }}>
        <Form onSubmit={save}>
          <Field>
            Name
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </Field>
          <Field>
            Email
            <Input value={user.email} disabled />
          </Field>
          <Button>Save Changes</Button>
          {message && <div>{message}</div>}
          {error && <ErrorText>{error}</ErrorText>}
        </Form>
      </Card>
    </>
  );
}
