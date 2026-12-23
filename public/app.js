const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
async function api(url, method = "GET", body) {
  const r = await fetch("/api/" + url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const data = await r.json();
  $("#msg").textContent = data.error || "";
  if (!r.ok) throw new Error(data.error);
  return data;
}
let data, editId;
async function load() {
  const d = await api("data");
  $("#login").hidden = true;
  $("#app").hidden = false;
  $("#adm").hidden = d.role !== "admin";
  const opts = (list, id) =>
    list
      .map(
        (x) =>
          `<option value="${x.id}" ${x.id === id ? "selected" : ""}>${esc(x.name)}</option>`,
      )
      .join("");
  $("#order [name=type]").innerHTML = $("#edit [name=type]").innerHTML = opts(
    d.types,
  );
  data = d;
  $("#orders").innerHTML =
    "<tr><th>№<th>Клиент<th>Устройство<th>Неисправность<th>Цена<th>Статус<th></tr>" +
    d.orders
      .map(
        (o) =>
          `<tr><td>${o.id}<td>${esc(o.full_name)}<br>${esc(o.phone)}<td>${esc(o.device)}<td>${esc(o.problem)}<td>${o.price}
    <td><select data-id="${o.id}">${opts(d.statuses, o.status_id)}</select><td><button data-edit="${o.id}">Изменить</button> ${d.role === "admin" ? `<button data-del="${o.id}">Удалить</button>` : ""}</tr>`,
      )
      .join("");
  $("#users").innerHTML = d.users
    .map((u) => `<li>${esc(u.login)} (${u.role})</li>`)
    .join("");
}
function onSubmit(id, url) {
  $(id).onsubmit = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    body.urgent = !!body.urgent;
    await api(url, "POST", body);
    e.target.reset();
    await load();
  };
}
onSubmit("#login", "login");
onSubmit("#order", "orders");
onSubmit("#user", "users");
$("#orders").onchange = async (e) => {
  await api("orders/" + e.target.dataset.id, "PUT", { status: e.target.value });
};
$("#orders").onclick = async (e) => {
  if (e.target.dataset.edit) {
    const o = data.orders.find((x) => x.id == e.target.dataset.edit),
      f = $("#edit").elements;
    editId = o.id;
    $("#num").textContent = o.id;
    f.namedItem("name").value = o.full_name;
    f.namedItem("phone").value = o.phone;
    f.namedItem("problem").value = o.problem;
    f.namedItem("price").value = o.price;
    f.namedItem("type").value = data.types.find((t) => t.name === o.device).id;
    $("#edit").hidden = false;
    $("#edit").scrollIntoView();
  }
  if (e.target.dataset.del) {
    await api("orders/" + e.target.dataset.del, "DELETE");
    await load();
  }
};
$("#out").onclick = async () => {
  await api("logout", "POST");
  location.reload();
};
$("#edit").onsubmit = async (e) => {
  e.preventDefault();
  await api(
    "orders/" + editId + "/edit",
    "PUT",
    Object.fromEntries(new FormData(e.target)),
  );
  e.target.hidden = true;
  await load();
};
$("#cancel").onclick = () => {
  $("#edit").hidden = true;
};
