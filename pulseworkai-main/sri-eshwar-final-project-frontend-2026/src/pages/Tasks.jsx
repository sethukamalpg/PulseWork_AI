import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import {
  HeaderRow,
  Title,
  Muted,
  Button,
  TaskGrid,
  Card,
  Badge,
  Row,
  Select,
  SecondaryButton,
  Empty,
  ErrorText,
} from "../styles";

export default function Tasks({ user }) {
  const [tasks, setTasks] = useState([]);
  const [role, setRole] = useState(user?.role || "user");
  const [statusFilter, setStatusFilter] = useState("all");
  const [error, setError] = useState("");
  const nav = useNavigate();

  async function load(filter = statusFilter) {
    setError("");
    try {
      const endpoint =
        filter === "all"
          ? "/task/getAllTasks"
          : `/task/getTaskByStatus?status=${encodeURIComponent(filter)}`;
      const [tasksRes, meRes] = await Promise.all([
        api.get(endpoint),
        user ? Promise.resolve(null) : api.get("/auth/me"),
      ]);
      setTasks(tasksRes.data?.data || []);
      if (meRes?.data?.user?.role) {
        setRole(meRes.data.user.role);
      } else if (user?.role) {
        setRole(user.role);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load tasks");
    }
  }

  async function status(id, nextStatus) {
    setError("");
    try {
      await api.patch(`/task/${id}/status`, { status: nextStatus });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update task status");
    }
  }

  async function remove(id) {
    setError("");
    try {
      await api.delete("/task/deleteTask", { data: { id } });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete task");
    }
  }

  useEffect(() => {
    load(statusFilter);
  }, [statusFilter, user]);

  return (
    <>
      <HeaderRow>
        <div>
          <Title>{role === "admin" ? "All Tasks" : "My Tasks"}</Title>
          <Muted>View and manage task progress.</Muted>
        </div>
        <Row>
          <Select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter tasks by status"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
          </Select>
          {role === "admin" && (
            <Button onClick={() => nav("/tasks/create")}>+ Create Task</Button>
          )}
        </Row>
      </HeaderRow>
      {error && <ErrorText>{error}</ErrorText>}
      {tasks.length === 0 ? (
        <Empty>No tasks found.</Empty>
      ) : (
        <TaskGrid>
          {tasks.map((task) => (
            <Card key={task._id}>
              <Row>
                <Badge $type={task.priority}>
                  {task.priority?.toUpperCase()}
                </Badge>
                <Badge>
                  {task.status?.replace(/[-_]/g, " ").toUpperCase()}
                </Badge>
              </Row>
              <h3>{task.title}</h3>
              <p>{task.description}</p>
              <Muted>Assigned to: {task.assignedTo?.name || "—"}</Muted>
              {role === "admin" ? (
                <Row style={{ marginTop: 14 }}>
                  <SecondaryButton onClick={() => remove(task._id)}>
                    Delete
                  </SecondaryButton>
                </Row>
              ) : (
                <Row style={{ marginTop: 14 }}>
                  <Select
                    value={task.status}
                    onChange={(event) => status(task._id, event.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="in-progress">In Progress</option>
                    <option value="completed">Completed</option>
                  </Select>
                </Row>
              )}
            </Card>
          ))}
        </TaskGrid>
      )}
    </>
  );
}
