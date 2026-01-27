-- 002_rpcs.sql
-- Funciones RPC/PLPGSQL para operaciones atómicas

-- Redeem reward: valida puntos y crea una redención atómica
create or replace function redeem_reward(p_user uuid, p_reward uuid)
returns jsonb language plpgsql as $$
declare
  v_cost int;
  v_points int;
  v_redemption_id uuid;
begin
  select points_cost into v_cost from rewards where id = p_reward;
  if v_cost is null then
    return jsonb_build_object('ok', false, 'error', 'reward_not_found');
  end if;

  select points into v_points from users where id = p_user for update;
  if v_points is null then
    return jsonb_build_object('ok', false, 'error', 'user_not_found');
  end if;

  if v_points < v_cost then
    return jsonb_build_object('ok', false, 'error', 'insufficient_points', 'required', v_cost, 'have', v_points);
  end if;

  -- Insert redemption and update user points
  insert into reward_redemptions (reward_id, user_id, points_spent, status)
  values (p_reward, p_user, v_cost, 'completed') returning id into v_redemption_id;

  update users set points = points - v_cost where id = p_user;

  return jsonb_build_object('ok', true, 'redemption_id', v_redemption_id);
end;
$$;

-- Complete task: marca la tarea, añade actividad y suma puntos al usuario (si aplica)
create or replace function complete_task(p_user uuid, p_task uuid)
returns jsonb language plpgsql as $$
declare
  v_points int;
  v_task_points int;
  v_status text;
begin
  select status, points into v_status, v_task_points from tasks where id = p_task for update;
  if v_status is null then
    return jsonb_build_object('ok', false, 'error', 'task_not_found');
  end if;

  if v_status = 'completed' then
    return jsonb_build_object('ok', false, 'error', 'already_completed');
  end if;

  -- mark task completed
  update tasks set status = 'completed', completed_at = now() where id = p_task;

  -- add points to user
  if v_task_points is null then
    v_task_points := 0;
  end if;

  update users set points = coalesce(points,0) + v_task_points where id = p_user returning points into v_points;

  -- insert activity
  insert into activities (user_id, type, message, data) values (p_user, 'task_completed', 'Task completed', jsonb_build_object('task_id', p_task, 'points', v_task_points));

  return jsonb_build_object('ok', true, 'user_points', v_points, 'task_points', v_task_points);
end;
$$;
