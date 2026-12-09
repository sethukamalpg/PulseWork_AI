import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import {
  HeaderRow,
  Title,
  Muted,
  Grid,
  Card,
  StatNumber,
  Button,
  Badge,
  Row,
} from "../styles";

export default function Dashboard({ user }) {
  const [data, setData] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  });
  const [recentTasks, setRecentTasks] = useState([]);
  const [role, setRole] = useState(user?.role || "user");
  const nav = useNavigate();

  async function loadDashboard() {
    try {
      const [statsRes, recentRes, meRes] = await Promise.all([
        api.get("/task/getAllTaskStats"),
        api.get("/task/getRecentTasks"),
        user ? Promise.resolve(null) : api.get("/auth/me"),
      ]);
      const stats = statsRes.data?.data || {};
      setData({
        total: stats.totalTasks ?? 0,
        pending: stats.totalPendingTasks ?? 0,
        inProgress: stats.totalInProgressTasks ?? 0,
        completed: stats.totalCompletedTasks ?? 0,
      });
      setRecentTasks(recentRes.data?.data || []);
      if (meRes?.data?.user?.role) {
        setRole(meRes.data.user.role);
      } else if (user?.role) {
        setRole(user.role);
      }
    } catch (err) {
      console.error("Failed to load dashboard:", err);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, [user]);

  return (
    <>
      <HeaderRow>
        <div>
          <Title>Dashboard</Title>
          <Muted>Simple task management for your workspace.</Muted>
        </div>
        {role === "admin" && (
          <Button onClick={() => nav("/tasks/create")}>+ Create Task</Button>
        )}
      </HeaderRow>
      <Grid>
        <Card>
          <Muted>Total Tasks</Muted>
          <StatNumber>{data.total}</StatNumber>
        </Card>
        <Card>
          <Muted>Pending</Muted>
          <StatNumber>{data.pending}</StatNumber>
        </Card>
        <Card>
          <Muted>In Progress</Muted>
          <StatNumber>{data.inProgress}</StatNumber>
        </Card>
        <Card>
          <Muted>Completed</Muted>
          <StatNumber>{data.completed}</StatNumber>
        </Card>
      </Grid>
      <Card>
        <h3>Quick overview</h3>
        <p>Use Tasks to manage work in your workspace.</p>
        {recentTasks.length > 0 && (
          <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
            {recentTasks.map((task) => (
              <Row
                key={task._id}
                style={{
                  justifyContent: "space-between",
                  paddingTop: 10,
                  borderTop: "1px solid #eee",
                }}
              >
                <div>
                  <strong>{task.title}</strong>
                  <Muted style={{ marginTop: 2 }}>
                    Assigned to: {task.assignedTo?.name || "—"}
                  </Muted>
                </div>
                <Row>
                  <Badge $type={task.priority}>
                    {task.priority?.toUpperCase()}
                  </Badge>
                  <Badge>
                    {task.status?.replace(/[-_]/g, " ").toUpperCase()}
                  </Badge>
                </Row>
              </Row>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
