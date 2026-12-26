const ALIX = window.__ALIX_FEATURES_LIB__;
const React = ALIX.React;
const ALIX_JSX = {
  jsx(type, props) {
    const merged = { ...props || {} };
    const kids = Array.prototype.slice.call(arguments, 2);
    if (kids.length === 1) merged.children = kids[0];
    else if (kids.length > 1) merged.children = kids;
    return ALIX.jsx(type, merged);
  },
  Fragment: ALIX.Fragment
};
const { useState, useEffect, useRef, useMemo, useCallback } = React;
function makeIcon(paths, opts) {
  return function Icon(props) {
    const size = props.size || 20;
    return ALIX.jsx("svg", {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: props.fill || "none",
      stroke: "currentColor",
      strokeWidth: props.strokeWidth || 1.9,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className: props.className,
      "aria-hidden": true,
      children: paths.map((d, i) => ALIX.jsx("path", { d, key: i }))
    });
  };
}
function makeIconWith(paths, extra) {
  return function Icon(props) {
    const size = props.size || 20;
    return ALIX.jsx("svg", {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: props.fill || "none",
      stroke: "currentColor",
      strokeWidth: props.strokeWidth || 1.9,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      className: props.className,
      "aria-hidden": true,
      children: [
        ...paths.map((d, i) => ALIX.jsx("path", { d, key: `p${i}` })),
        ...extra.map((shape, i) => ALIX.jsx(shape.tag, { ...shape.attrs, key: `s${i}` }))
      ]
    });
  };
}
const IconUsers = makeIconWith(
  ["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M22 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
  [{ tag: "circle", attrs: { cx: 9, cy: 7, r: 4 } }]
);
const IconPlus = makeIcon(["M12 5v14", "M5 12h14"]);
const IconBack = makeIcon(["M15 18l-6-6 6-6"]);
const IconClose = makeIcon(["M18 6L6 18", "M6 6l12 12"]);
const IconCheck = makeIcon(["M20 6L9 17l-5-5"]);
const IconMore = makeIconWith(
  [],
  [
    { tag: "circle", attrs: { cx: 12, cy: 5, r: 1 } },
    { tag: "circle", attrs: { cx: 12, cy: 12, r: 1 } },
    { tag: "circle", attrs: { cx: 12, cy: 19, r: 1 } }
  ]
);
const IconNote = makeIcon(["M4 5h16v11l-4 4H4z", "M8 10h8", "M8 14h5"]);
const IconBookmark = makeIcon(["M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"]);
const IconQuestion = makeIconWith(
  ["M9.1 9a3 3 0 1 1 4.6 2.6c-.9.6-1.7 1.3-1.7 2.4"],
  [{ tag: "circle", attrs: { cx: 12, cy: 18, r: 1 } }]
);
const IconClock = makeIconWith(["M12 7v5l3 2"], [{ tag: "circle", attrs: { cx: 12, cy: 12, r: 9 } }]);
const IconSparkle = makeIcon(["M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z", "M19 16l.9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9z"]);
const IconEye = makeIconWith(["M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"], [
  { tag: "circle", attrs: { cx: 12, cy: 12, r: 3 } }
]);
const IconVideo = makeIconWith(["M15 10l6-3v10l-6-3"], [{ tag: "rect", attrs: { x: 2, y: 6, width: 13, height: 12, rx: 2 } }]);
const IconImage = makeIconWith(["M22 15l-5-5L5 22"], [
  { tag: "rect", attrs: { x: 3, y: 3, width: 18, height: 18, rx: 2 } },
  { tag: "circle", attrs: { cx: 8.5, cy: 8.5, r: 1.5 } }
]);
const IconMusic = makeIconWith(["M9 18V5l10-2v13"], [
  { tag: "circle", attrs: { cx: 6, cy: 18, r: 3 } },
  { tag: "circle", attrs: { cx: 16, cy: 16, r: 3 } }
]);
const IconLink = makeIcon(["M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1", "M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"]);
const IconTrash = makeIcon(["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6", "M10 11v6", "M14 11v6"]);
const IconUserPlus = makeIconWith(["M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", "M19 8v6", "M22 11h-6"], [
  { tag: "circle", attrs: { cx: 9, cy: 7, r: 4 } }
]);
const IconSettings = makeIconWith(["M4 6h16", "M4 12h16", "M4 18h16"], []);
const IconChevron = makeIcon(["M9 18l6-6-6-6"]);
const IconRepost = makeIcon(["M17 2l4 4-4 4", "M3 11v-1a4 4 0 0 1 4-4h14", "M7 22l-4-4 4-4", "M21 13v1a4 4 0 0 1-4 4H3"]);
const IconPalette = makeIconWith(["M12 21a9 9 0 1 1 9-9c0 2-1.5 3-3 3h-2a2 2 0 0 0-1 3.7A1.8 1.8 0 0 1 12 21z"], [
  { tag: "circle", attrs: { cx: 8, cy: 10, r: 1 } },
  { tag: "circle", attrs: { cx: 12, cy: 7, r: 1 } },
  { tag: "circle", attrs: { cx: 16, cy: 10, r: 1 } }
]);
const IconPin = makeIconWith(["M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z"], [
  { tag: "circle", attrs: { cx: 12, cy: 10, r: 2.5 } }
]);
function cx() {
  return Array.prototype.filter.call(arguments, Boolean).join(" ");
}
function timeAgo(iso) {
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const diff = Math.max(0, Date.now() - then);
  const min = Math.floor(diff / 6e4);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 5) return `${weeks}w`;
  return new Date(then).toLocaleDateString(void 0, { month: "short", day: "numeric" });
}
function dayLabel(iso) {
  return new Date(iso).toLocaleDateString(void 0, { month: "short", day: "numeric", year: "numeric" });
}
function Button(props) {
  const variant = props.variant ? ` ax-btn--${props.variant}` : "";
  const size = props.size === "sm" ? " ax-btn--sm" : "";
  const block = props.block ? " ax-btn--block" : "";
  return ALIX.jsx("button", {
    type: props.type || "button",
    onClick: props.onClick,
    disabled: props.disabled || props.pending,
    className: cx("ax-btn", variant, size, block, props.className),
    "aria-label": props["aria-label"],
    children: props.pending ? ALIX.jsx(Spinner, { size: 15 }) : props.children
  });
}
function IconButton(props) {
  return ALIX.jsx("button", {
    type: "button",
    onClick: props.onClick,
    className: cx("ax-iconbtn", props.className),
    "aria-label": props.label,
    title: props.label,
    children: ALIX.jsx(props.icon, { size: props.size || 19 })
  });
}
function Spinner(props) {
  const size = props.size || 18;
  return ALIX.jsx("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    className: "ax-spin",
    "aria-hidden": true,
    children: ALIX.jsx("circle", {
      cx: 12,
      cy: 12,
      r: 9,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 3,
      strokeDasharray: "42 22",
      strokeLinecap: "round"
    })
  });
}
function Field(props) {
  return ALIX.jsx("label", {
    className: "ax-field",
    children: [
      ALIX.jsx("span", { className: "ax-label", children: props.label, key: "l" }),
      props.children,
      props.hint ? ALIX.jsx("span", { className: "ax-hint", children: props.hint, key: "h" }) : null
    ]
  });
}
function Sheet(props) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") props.onClose?.();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, []);
  return ALIX.jsx("div", {
    className: "ax-backdrop",
    role: "dialog",
    "aria-modal": "true",
    children: ALIX.jsxs("div", {
      className: "ax-sheet",
      children: [
        ALIX.jsxs("div", {
          className: "ax-sheet-head",
          key: "head",
          children: [
            ALIX.jsx("h2", { className: "ax-sheet-title", children: props.title }),
            ALIX.jsx("span", { className: "ax-spacer" }),
            ALIX.jsx(IconButton, { icon: IconClose, label: "Close", onClick: props.onClose })
          ]
        }),
        ALIX.jsx("div", { className: "ax-sheet-body", children: props.children, key: "body" })
      ]
    })
  });
}
function Empty(props) {
  return ALIX.jsxs("div", {
    className: "ax-empty",
    children: [
      props.icon ? ALIX.jsx("span", { className: "ax-empty-icon", children: ALIX.jsx(props.icon, { size: 24 }) }) : null,
      ALIX.jsx("p", { className: "ax-empty-title", children: props.title }),
      props.description ? ALIX.jsx("p", { className: "ax-empty-text", children: props.description }) : null,
      props.action || null
    ]
  });
}
function Avatar(props) {
  const size = props.size || 44;
  const [failed, setFailed] = useState(null);
  if (props.src && failed !== props.src) {
    return ALIX.jsx("img", {
      src: props.src,
      alt: "",
      className: cx("ax-avatar", props.rounded === false ? "ax-circle-avatar" : "", props.className),
      style: { width: size, height: size },
      loading: "lazy",
      onError: () => setFailed(props.src)
    });
  }
  return ALIX.jsx("span", {
    className: cx("ax-avatar", props.rounded === false ? "ax-circle-avatar" : "", props.className),
    style: {
      width: size,
      height: size,
      display: "grid",
      placeItems: "center",
      fontWeight: 600,
      fontSize: Math.round(size / 2.6),
      color: "var(--text-muted)"
    },
    children: (props.name || "?").slice(0, 1).toUpperCase()
  });
}
function ErrorLine(props) {
  if (!props.error) return null;
  return ALIX.jsx("p", { className: "ax-error", role: "alert", children: props.error });
}
function TopBar(props) {
  return ALIX.jsxs("div", {
    className: "ax-head",
    children: [
      props.back ? ALIX.jsx(IconButton, { icon: IconBack, label: "Back", onClick: props.back, className: props.backClass }) : null,
      ALIX.jsxs("div", {
        className: "ax-grow",
        children: [
          ALIX.jsx("h1", { className: cx("ax-title", props.small ? "ax-title--sm" : ""), children: props.title }),
          props.subtitle ? ALIX.jsx("p", { className: "ax-sub", children: props.subtitle }) : null
        ]
      }),
      props.actions || null
    ]
  });
}
function SkeletonList(props) {
  return ALIX.jsx("div", {
    className: "ax-stack",
    "aria-hidden": true,
    children: Array.from({ length: props.rows || 4 }).map(
      (_, index) => ALIX.jsx("div", { className: "ax-card ax-row", children: [
        ALIX.jsx("span", { className: "ax-skel", style: { width: 44, height: 44, borderRadius: 999 } }),
        ALIX.jsx("span", { className: "ax-grow ax-stack", children: [
          ALIX.jsx("span", { className: "ax-skel", style: { height: 11, width: "45%" } }),
          ALIX.jsx("span", { className: "ax-skel", style: { height: 9, width: "30%" } })
        ] })
      ] }, index)
    )
  });
}
function useApi(key, path, options) {
  const opts = options || {};
  return ALIX.useQuery({
    queryKey: [key, path],
    queryFn: () => ALIX.api(path),
    enabled: opts.enabled !== false,
    staleTime: opts.staleTime || 15e3,
    refetchOnWindowFocus: opts.refetchOnWindowFocus !== false
  });
}
function QueryFailure({ query }) {
  return ALIX.jsxs("div", { role: "alert", className: "ax-stack", children: [
    ALIX.jsx("p", { className: "ax-hint", children: "Could not load this content." }),
    ALIX.jsx(Button, { size: "sm", disabled: query.isFetching, onClick: () => query.refetch(),
      children: query.isFetching ? "Loading…" : "Retry" })
  ] });
}
function useAction() {
  const client = ALIX.useQueryClient();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(
    async (task, opts) => {
      setPending(true);
      setError("");
      try {
        const result = await task();
        if (opts?.keys) await Promise.all(opts.keys.map(key => client.invalidateQueries({ queryKey: [key] })));
        else await client.invalidateQueries();
        if (opts?.toast) ALIX.toast(opts.toast);
        if (opts?.after) opts.after(result);
        return result;
      } catch (err) {
        setError(err?.message || "Something went wrong");
        return null;
      } finally {
        setPending(false);
      }
    },
    [client]
  );
  return { run, pending, error, setError };
}
function useToastOnChange(message) {
  useEffect(() => {
    if (message) ALIX.toast(message);
  }, [message]);
}
function MediaPicker(props) {
  const inputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    return () => {
      if (preview?.src) URL.revokeObjectURL(preview.src);
    };
  }, [preview]);
  async function pick(file) {
    if (!file) return;
    setBusy(true);
    props.onBusy?.(true);
    props.onReady(null);
    props.onError?.("");
    try {
      const local = URL.createObjectURL(file);
      setPreview({ src: local, kind: file.type.startsWith("video/") ? "video" : "image", name: file.name });
      const media = await ALIX.upload(file, props.purpose || "post");
      props.onReady(media);
    } catch (err) {
      props.onError?.(err?.message || "Upload failed");
      setPreview(null);
    } finally {
      setBusy(false);
      props.onBusy?.(false);
    }
  }
  return ALIX.jsxs("div", {
    className: "ax-stack",
    children: [
      ALIX.jsx("input", {
        ref: inputRef,
        type: "file",
        accept: props.accept || "image/*,video/*",
        hidden: true,
        onChange: (event) => { const file = event.target.files?.[0]; event.target.value = ""; if (!busy) pick(file); }
      }),
      preview ? ALIX.jsxs("div", {
        className: "ax-row",
        children: [
          preview.kind === "video" ? ALIX.jsx("video", { src: preview.src, className: "ax-avatar", style: { width: 62, height: 62, borderRadius: 10 }, muted: true, playsInline: true }) : ALIX.jsx("img", { src: preview.src, alt: "", className: "ax-avatar", style: { width: 62, height: 62, borderRadius: 10 } }),
          ALIX.jsxs("div", {
            className: "ax-grow",
            children: [
              ALIX.jsx("p", { className: "ax-body", children: preview.name, style: { margin: 0 } }),
              ALIX.jsx("p", { className: "ax-hint", children: busy ? "Uploading\u2026" : "Ready to publish" })
            ]
          }),
          ALIX.jsx(IconButton, {
            icon: IconTrash,
            label: "Remove media",
            disabled: busy,
            onClick: () => {
              setPreview(null);
              props.onReady(null);
            }
          })
        ]
      }) : ALIX.jsx(Button, {
        size: "sm",
        variant: "ghost",
        onClick: () => inputRef.current?.click(),
        pending: busy,
        children: [
          ALIX.jsx(IconImage, { size: 15, key: "i" }),
          ALIX.jsx("span", { children: props.accept === "image/*" ? "Add photo" : "Add photo or video", key: "t" })
        ]
      })
    ]
  });
}
function MediaThumb(props) {
  const media = props.media;
  if (!media) return ALIX.jsx("span", { className: "ax-cell", style: { background: "var(--surface-2)" } });
  if (media.kind === "video" && !media.thumbUrl) {
    return ALIX.jsx("video", { src: media.url, muted: true, playsInline: true, preload: "metadata" });
  }
  return ALIX.jsx("img", { src: media.thumbUrl || media.url, alt: "", loading: "lazy" });
}
function CircleCard(props) {
  const circle = props.circle;
  return ALIX.jsx(ALIX.Link, {
    to: `/circles/${circle.id}`,
    className: "ax-card ax-row",
    style: { textDecoration: "none", color: "inherit", alignItems: "center" },
    children: [
      ALIX.jsx(Avatar, { src: circle.avatarUrl, name: circle.name, size: 48, rounded: false }),
      ALIX.jsxs("div", {
        className: "ax-grow",
        children: [
          ALIX.jsxs("div", {
            className: "ax-row",
            children: [
              ALIX.jsxs("span", { className: "ax-row ax-grow", style: { minWidth: 0, gap: 5 }, children: [
                ALIX.jsx("strong", { className: "ax-body ax-truncate", children: circle.name }),
                circle.isVerified && ALIX.jsx(ALIX.Verified, { size: 14, label: "Verified Circle" })
              ] }),
              circle.unreadCount > 0 ? ALIX.jsx("span", { className: "ax-badge-count", children: circle.unreadCount > 9 ? "9+" : circle.unreadCount }) : null
            ]
          }),
          ALIX.jsxs("p", {
            className: "ax-hint",
            children: [
              `${circle.memberCount} ${circle.memberCount === 1 ? "member" : "members"}`,
              circle.lastActivityAt ? ` \xB7 active ${timeAgo(circle.lastActivityAt)} ago` : " \xB7 no posts yet"
            ]
          })
        ]
      }),
      ALIX.jsx(IconChevron, { size: 16 })
    ]
  });
}
function CircleOptions({value,set}) {
  return ALIX.jsx("div",{className:"ax-stack",children:[
    ["hideMembers","Only managers can see the member list"],
    ["ownerPosts","Only the owner can publish posts and stories"],
    ["discussion","Allow discussion on posts"]
  ].map(([key,label])=>ALIX.jsxs("label",{className:"ax-row",children:[
    ALIX.jsx("input",{type:"checkbox",checked:!!value[key],onChange:e=>set({...value,[key]:e.target.checked})}),label
  ]},key))});
}
function useCircleEvents(id) {
  const client=ALIX.useQueryClient();
  useEffect(()=>window.AlixRealtime?.subscribe(event=>{
    if(event.type!=="circle" && event.type!=="reconnect")return;
    if(id && event.circleId && id!==event.circleId)return;
    for(const key of id?["circle","circle-posts"]:["circles"]){
      if(event.removed)client.removeQueries({queryKey:[key]});
      client.invalidateQueries({queryKey:[key]});
    }
    if(id && event.removed)location.replace("/circles");
  }),[id,client]);
}
function CirclesPage() {
  useCircleEvents();
  const [filter,setFilter]=useState("");
  const [options,setOptions]=useState({discussion:true});
  const [invitees,setInvitees]=useState("");
  const query = useApi("circles", "/api/circles");
  const [creating, setCreating] = useState(false);
  const [invitesOpen, setInvitesOpen] = useState(false);
  const action = useAction();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [avatar, setAvatar] = useState(null);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const data = query.data || {};
  const circles = (data.items||[]).filter(c=>(c.name+" "+c.description).toLowerCase().includes(filter.trim().toLowerCase()));
  const invitations = data.invitations || [];
  async function create() {
    if (!name.trim() || avatarBusy) return;
    await action.run(
      () => ALIX.post("/api/circles", { name, description, ...options, invitees:invitees.split(/[,\s]+/), avatarMediaId: avatar?.id }),
      {
        toast: "Circle created",
        keys: ["circles"],
        after: () => {
          setCreating(false);setOptions({discussion:true});setInvitees("");
          setName("");
          setDescription("");
          setAvatar(null);
        }
      }
    );
  }
  async function respond(invite, accept) {
    await action.run(() => ALIX.post(`/api/circles/invitations/${invite.id}/${accept ? "accept" : "decline"}`), {
      toast: accept ? "You joined the circle" : "Invitation declined"
    });
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, {
        title: "Circles",
        subtitle: "Small, private spaces for the people you choose.",
        actions: ALIX.jsx(Button, { variant: "primary", size: "sm", onClick: () => setCreating(true), children: [
          ALIX.jsx(IconPlus, { size: 15 }),
          "New"
        ] })
      }),
      ALIX.jsx("input",{type:"search",className:"ax-input",placeholder:"Search circles and descriptions",value:filter,onChange:e=>setFilter(e.target.value)}),
      invitations.length > 0 ? ALIX.jsxs("div", {
        className: "ax-card",
        children: [
          ALIX.jsxs("div", {
            className: "ax-row",
            children: [
              ALIX.jsx("strong", { className: "ax-title--sm", children: "Invitations" }),
              ALIX.jsx("span", { className: "ax-spacer" }),
              ALIX.jsx("span", { className: "ax-chip", children: invitations.length })
            ]
          }),
          ALIX.jsx("div", {
            className: "ax-list",
            children: invitations.map(
              (invite) => ALIX.jsxs("div", {
                className: "ax-item",
                children: [
                  ALIX.jsx(Avatar, { src: invite.circle.avatarUrl, name: invite.circle.name, size: 40, rounded: false }),
                  ALIX.jsxs("div", {
                    className: "ax-grow",
                    children: [
                      ALIX.jsxs("p", { className: "ax-body ax-row", style: { margin: 0, fontWeight: 600, gap: 5 }, children: [invite.circle.name, invite.circle.isVerified && ALIX.jsx(ALIX.Verified, { size: 14, label: "Verified Circle" })] }),
                      ALIX.jsxs("p", { className: "ax-hint", children: [`${invite.circle.memberCount} members \xB7 @`, invite.invitedBy?.username] })
                    ]
                  }),
                  ALIX.jsx(Button, { size: "sm", variant: "primary", onClick: () => respond(invite, true), children: "Join" }),
                  ALIX.jsx(Button, { size: "sm", variant: "ghost", onClick: () => respond(invite, false), children: "Not now" })
                ]
              }, invite.id)
            )
          })
        ]
      }) : null,
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 3 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : circles.length === 0 ? ALIX.jsx(Empty, {
        icon: IconUsers,
        title: filter?"No matching circles":"No circles yet",
        description: "Create a circle for family, your team, or the group chat that never sleeps.",
        action: ALIX.jsx(Button, { variant: "primary", onClick: () => setCreating(true), children: "Create a circle" })
      }) : ALIX.jsx("div", {
        className: "ax-stack",
        children: circles.map((circle) => ALIX.jsx(CircleCard, { circle }, circle.id))
      }),
      ErrorLine({ error: action.error }),
      creating ? ALIX.jsx(Sheet, {
        title: "New circle",
        onClose: () => setCreating(false),
        children: [
          ALIX.jsx(Field, {
            label: "Name",
            children: ALIX.jsx("input", {
              className: "ax-input",
              value: name,
              maxLength: 60,
              placeholder: "Sunday cooks",
              onChange: (event) => setName(event.target.value)
            })
          }),
          ALIX.jsx(Field, {
            label: "Description",
            hint: "Only members can see this circle.",
            children: ALIX.jsx("textarea", {
              className: "ax-textarea",
              value: description,
              maxLength: 300,
              onChange: (event) => setDescription(event.target.value)
            })
          }),
          ALIX.jsx(Field,{label:"Invite members",children:ALIX.jsx("input",{className:"ax-input",placeholder:"@username, @username",value:invitees,onChange:e=>setInvitees(e.target.value)})}),
          ALIX.jsx(CircleOptions,{value:options,set:setOptions}),
          ErrorLine({error:action.error}),
          ALIX.jsx(Field, {
            label: "Cover image",
            children: ALIX.jsx(MediaPicker, {
              accept: "image/*",
              purpose: "post",
              onReady: setAvatar,
              onBusy: setAvatarBusy,
              onError: action.setError
            })
          }),
          ALIX.jsx(Button, {
            variant: "primary",
            block: true,
            onClick: create,
            pending: action.pending,
            disabled: !name.trim() || avatarBusy,
            children: "Create circle"
          })
        ]
      }) : null
    ]
  });
}
function CircleDetail() {
  const params = ALIX.useParams();
  const circleId = params.id;
  useCircleEvents(circleId);
  const [editing,setEditing]=useState(null);
  const [memberSearch,setMemberSearch]=useState("");
  const [search,setSearch]=useState("");
  const [older,setOlder]=useState([]);
  useEffect(()=>{setOlder([]);setEditing(null);setSearch("");setCaption("");setMedia(null);setMembersOpen(false);setInviteOpen(false);setPhotoOpen(false);},[circleId]);
  const navigate = ALIX.useNavigate();
  const query = useApi("circle", `/api/circles/${circleId}`, { enabled: !!circleId });
  const postsQuery = useApi("circle-posts", `/api/circles/${circleId}/posts`, { enabled: !!circleId });
  const action = useAction();
  const [caption, setCaption] = useState("");
  const [audience, setAudience] = useState("circle");
  const [media, setMedia] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pickerVersion, setPickerVersion] = useState(0);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [username, setUsername] = useState("");
  const circle = query.isError?null:query.data?.circle;
  const pages=[postsQuery.data,...older].filter(Boolean);
  const posts=[...new Map(pages.flatMap(p=>p.items).map(p=>[p.id,p])).values()].filter(p=>(p.caption+" "+p.author.username).toLowerCase().includes(search.toLowerCase()));
  const preference=body=>action.run(()=>ALIX.post("/api/circles/"+circleId+"/preferences",body),{keys:["circle","circles"],toast:"Preferences updated"});
  useEffect(() => {
    if (circle) ALIX.post(`/api/circles/${circleId}/read`).catch(() => {
    });
  }, [circleId, circle?.id]);
  if (query.isPending) return ALIX.jsx("div", { className: "ax-page", children: ALIX.jsx(SkeletonList, { rows: 4 }) });
  if (!circle) {
    return ALIX.jsxs("div", {
      className: "ax-page",
      children: [
        ALIX.jsx(TopBar, { title: "Circle", back: () => navigate("/circles") }),
        ALIX.jsx(Empty, { icon: IconUsers, title: "Circle unavailable", description: "You are not a member of this circle." })
      ]
    });
  }
  async function publish() {
    const body = caption.trim();
    if (uploading || (!body && !media)) return;
    await action.run(() => ALIX.post(`/api/circles/${circleId}/posts`, { caption: body, mediaIds: media ? [media.id] : [], audience }), {
      toast: audience === "public" ? "Published publicly" : "Shared with the circle",
      keys: ["circle-posts", "circles"],
      after: () => {
        setCaption("");
        setAudience("circle");
        setMedia(null);
        setPickerVersion(value => value + 1);
      }
    });
  }
  async function savePhoto() {
    if (!photo || photoBusy) return;
    await action.run(() => ALIX.api(`/api/circles/${circleId}/photo`, { method: "PATCH", body: { avatarMediaId: photo.id } }), {
      toast: "Circle photo updated", keys: ["circle", "circles"],
      after: () => { setPhoto(null); setPhotoOpen(false); }
    });
  }
  async function invite() {
    if (!username.trim()) return;
    await action.run(() => ALIX.post(`/api/circles/${circleId}/invite`, { username }), {
      toast: "Invitation sent",
      after: () => {
        setUsername("");
        setInviteOpen(false);
      }
    });
  }
  async function removeMember(member) {
    if (!window.confirm(`Remove @${member.username} from ${circle.name}?`)) return;
    await action.run(() => ALIX.del(`/api/circles/${circleId}/members/${member.id}`), { toast: "Member removed" });
  }
  async function leave() {
    if (!window.confirm(`Leave ${circle.name}?`)) return;
    const result = await action.run(() => ALIX.post(`/api/circles/${circleId}/leave`), { toast: "You left the circle" });
    if (result) navigate("/circles");
  }
  async function remove() {
    if (!window.confirm(`Delete ${circle.name} and its posts? This cannot be undone.`)) return;
    const result = await action.run(() => ALIX.del(`/api/circles/${circleId}`), { toast: "Circle deleted" });
    if (result) navigate("/circles");
  }
  return ALIX.jsxs("div", {
    className: "ax-page ax-circle-enter",
    children: [
      ALIX.jsx(TopBar, {
        title: ALIX.jsxs("span", { className: "ax-row", style: { gap: 5 }, children: [circle.name, circle.isVerified && ALIX.jsx(ALIX.Verified, { size: 16, label: "Verified Circle" })] }),
        subtitle: `${circle.memberCount} ${circle.memberCount === 1 ? "member" : "members"}`,
        back: () => navigate("/circles"),
        actions: circle.isAdmin && ALIX.jsx(IconButton, { icon: IconUserPlus, label: "Invite someone", onClick: () => setInviteOpen(true) })
      }),
      ALIX.jsxs("div", {
        className: "ax-card ax-row",
        children: [
          ALIX.jsx(Avatar, { src: circle.avatarUrl, name: circle.name, size: 56, rounded: false }),
          ALIX.jsxs("div", {
            className: "ax-grow",
            children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: circle.description || "Private circle" }),
              ALIX.jsxs("div", {
                className: "ax-row",
                style: { marginTop: 6 },
                children: [
                  ALIX.jsx("button", {
                    className: "ax-btn ax-btn--sm",
                    disabled: circle.hideMembers && !circle.isAdmin,onClick: () => setMembersOpen(true),
                    children: `${circle.members?.length || circle.memberCount} members`
                  }),
                  circle.isAdmin ? ALIX.jsx(Button, { size: "sm", variant: "ghost", onClick: () => {
                    action.setError(""); setPhoto(null); setPhotoOpen(true);
                  }, children: circle.avatarUrl ? "Change circle photo" : "Add circle photo" }) : null
                ]
              })
            ]
          })
        ]
      }),
      ALIX.jsxs("div",{className:"ax-row",style:{flexWrap:"wrap"},children:[
        circle.role==="owner" && ALIX.jsx(Button,{size:"sm",onClick:()=>setEditing(circle),children:"Settings"}),
        ALIX.jsx(Button,{size:"sm",onClick:()=>preference({muted:!circle.muted}),children:circle.muted?"Unmute":"Mute"}),
        ALIX.jsx(Button,{size:"sm",onClick:()=>preference({first:true}),children:"Move to top"})
      ]}),
      editing && ALIX.jsx(Sheet,{title:"Circle settings",onClose:()=>setEditing(null),children:[
        ...["name","description"].map(key=>ALIX.jsx(Field,{label:key==="name"?"Name":"Description",children:ALIX.jsx("input",{className:"ax-input",value:editing[key],maxLength:key==="name"?60:300,onChange:e=>setEditing({...editing,[key]:e.target.value})})},key)),
        ALIX.jsx(CircleOptions,{value:editing,set:setEditing}),
        ErrorLine({error:action.error}),
        ALIX.jsx(Button,{variant:"primary",pending:action.pending,onClick:()=>action.run(()=>ALIX.api("/api/circles/"+circleId,{method:"PATCH",body:{name:editing.name,description:editing.description,ownerPosts:editing.ownerPosts,discussion:editing.discussion,hideMembers:editing.hideMembers}}),{keys:["circle","circles"],after:()=>setEditing(null)}),children:"Save changes"})
      ]}),
      circle.canPost && ALIX.jsxs("div", {
        className: "ax-card ax-stack",
        children: [
          ALIX.jsxs("label", { className:"ax-stack", children:[
            "Audience",
            ALIX.jsxs("select",{className:"ax-input",value:audience,onChange:event=>setAudience(event.target.value),children:[
              ALIX.jsx("option",{value:"circle",children:"Circle members"}),
              ALIX.jsx("option",{value:"public",children:"Public feed"})
            ]})
          ]}),
          ALIX.jsx("textarea", {
            className: "ax-textarea",
            placeholder: `Share something with ${circle.name}\u2026`,
            value: caption,
            maxLength: 2200,
            onChange: (event) => setCaption(event.target.value)
          }),
          ALIX.jsx(MediaPicker, { purpose: "post", onReady: setMedia, onBusy: setUploading, onError: action.setError }, `media-${circleId}-${pickerVersion}`),
          ALIX.jsxs("div", {
            className: "ax-row",
            children: [
              ALIX.jsx("span", { className: "ax-hint ax-grow", children: audience === "public" ? "Non-members can see this in the public feed." : "Only circle members can see this." }),
              ALIX.jsx(Button, {
                variant: "primary",
                size: "sm",
                onClick: publish,
                pending: action.pending,
                disabled: uploading || (!caption.trim() && !media),
                children: "Post"
              })
            ]
          }),
          ErrorLine({ error: action.error })
        ]
      }),
      photoOpen && ALIX.jsx(Sheet, { title: "Circle photo",
        onClose: () => { if (!photoBusy && !action.pending) setPhotoOpen(false); },
        children: ALIX.jsxs("div", { className: "ax-stack", children: [
          ALIX.jsx(MediaPicker, { accept: "image/*", purpose: "post", onBusy: setPhotoBusy, onReady: setPhoto, onError: action.setError }),
          ALIX.jsx(Button, { variant: "primary", disabled: photoBusy || !photo, pending: action.pending, onClick: savePhoto, children: "Save circle photo" }),
          ErrorLine({ error: action.error })
        ] })
      }),
      ALIX.jsx("input",{className:"ax-input",type:"search",placeholder:"Search loaded posts and creators",value:search,onChange:e=>setSearch(e.target.value)}),
      postsQuery.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : postsQuery.isError && !postsQuery.data ? ALIX.jsx(QueryFailure, { query: postsQuery }) : posts.length === 0 ? ALIX.jsx(Empty, { icon: IconNote, title: "Nothing here yet", description: "Be the first to share something in this circle." }) : ALIX.jsx("div", {
        className: "ax-stack",
        children: posts.map(
          (post) => ALIX.jsxs("div", {
            className: "ax-card ax-stack",
            children: [
              ALIX.jsxs("div", {
                className: "ax-row",
                children: [
                  ALIX.jsx(Avatar, { src: circle.avatarUrl, name: circle.name, size: 38 }),
                  ALIX.jsxs("div", {
                    className: "ax-grow",
                    children: [
                      ALIX.jsx("strong", { className: "ax-body", children: circle.name }),
                      ALIX.jsx(ALIX.Link, { to: "/u/" + encodeURIComponent(post.author.username), className: "ax-hint", style: {display:"block"}, children: "Posted by " + post.author.fullName }),
                      ALIX.jsx("p", { className: "ax-hint", children: timeAgo(post.createdAt) + (post.isPublic ? " · Public" : "") })
                    ]
                  }),
                  ALIX.jsx(ALIX.Link, { to: `/p/${post.id}${circle.discussion?"?comments=1":""}`, className: "ax-btn ax-btn--sm ax-btn--ghost", children: circle.discussion?"Discuss":"Open" })
                ]
              }),
              post.caption ? ALIX.jsx("p", { className: "ax-body", style: { margin: 0, whiteSpace: "pre-line" }, children: post.caption }) : null,
              post.media?.length ? ALIX.jsx("div", {
                className: "ax-grid",
                children: post.media.map(
                  (item) => ALIX.jsx("span", { className: "ax-cell", children: ALIX.jsx(MediaThumb, { media: item }) }, item.id)
                )
              }) : null
            ]
          }, post.id)
        )
      }),
      ALIX.jsxs("div", {
        className: "ax-row",
        children: [
          circle.isAdmin ? ALIX.jsx(Button, { size: "sm", variant: "ghost", onClick: () => setInviteOpen(true), children: "Invite people" }) : null,
          ALIX.jsx("span", { className: "ax-spacer" }),
          circle.role === "owner" ? ALIX.jsx(Button, { size: "sm", variant: "danger", onClick: remove, children: "Delete circle" }) : ALIX.jsx(Button, { size: "sm", variant: "ghost", onClick: leave, children: "Leave circle" })
        ]
      }),
      inviteOpen ? ALIX.jsx(Sheet, {
        title: "Invite to circle",
        onClose: () => setInviteOpen(false),
        children: [
          ALIX.jsx(Field, {
            label: "Username",
            hint: "They will get an invitation in Circles.",
            children: ALIX.jsx("input", {
              className: "ax-input",
              value: username,
              placeholder: "@username",
              autoCapitalize: "none",
              onChange: (event) => setUsername(event.target.value)
            })
          }),
          ALIX.jsx(Button, { variant: "primary", block: true, onClick: invite, pending: action.pending, disabled: !username.trim(), children: "Send invitation" }),
          circle.pendingInvites?.length ? ALIX.jsxs("div", {
            children: [
              ALIX.jsx("p", { className: "ax-label", children: "Waiting to join" }),
              ALIX.jsx("div", {
                className: "ax-list",
                children: circle.pendingInvites.map(
                  (invite2) => ALIX.jsxs("div", {
                    className: "ax-item",
                    children: [
                      ALIX.jsx(Avatar, { name: invite2.fullName, size: 32 }),
                      ALIX.jsx("span", { className: "ax-body ax-grow", children: `@${invite2.username}` }),
                      ALIX.jsx("span", { className: "ax-chip ax-chip--plain", children: "Pending" })
                    ]
                  }, invite2.id)
                )
              })
            ]
          }) : null
        ]
      }) : null,
      pages.at(-1)?.nextCursor && ALIX.jsx(Button,{disabled:action.pending,onClick:()=>action.run(()=>ALIX.api("/api/circles/"+circleId+"/posts?cursor="+encodeURIComponent(pages.at(-1).nextCursor)),{keys:[],after:page=>setOlder([...older,page])}),children:"Load older posts"}),
      membersOpen ? ALIX.jsx(Sheet, {
        title: "Members",
        onClose: () => setMembersOpen(false),
        children: ALIX.jsx("div", {
          className: "ax-list",
          children: [ALIX.jsx("input",{type:"search",className:"ax-input",placeholder:"Find members",value:memberSearch,onChange:e=>setMemberSearch(e.target.value)},"search")].concat((circle.members||[]).filter(m=>(m.username+" "+m.fullName).toLowerCase().includes(memberSearch.toLowerCase())).map(
            (member) => ALIX.jsxs("div", {
              className: "ax-item",
              children: [
                ALIX.jsx(Avatar, { src: member.avatarUrl, name: member.fullName, size: 36 }),
                ALIX.jsxs("div", {
                  className: "ax-grow",
                  children: [
                    ALIX.jsx(ALIX.Link, { to: `/u/${member.username}`, className: "ax-body", style: { fontWeight: 600, color: "inherit" }, children: member.fullName }),
                    ALIX.jsxs("p", { className: "ax-hint", children: ["@", member.username, member.role === "owner" ? " \xB7 owner" : member.role === "admin" ? " \xB7 admin" : ""] })
                  ]
                }),
                circle.isAdmin && member.role !== "owner" ? ALIX.jsx(IconButton, { icon: IconTrash, label: `Remove ${member.username}`, onClick: () => removeMember(member) }) : null
              ]
            }, member.id)
          ))
        })
      }) : null
    ]
  });
}
const AUDIENCE_LABEL = { everyone: "Everyone", followers: "Followers", close_friends: "Close friends" };
function NoteBubble(props) {
  const note = props.note;
  return ALIX.jsxs("button", {
    type: "button",
    className: "ax-note",
    onClick: () => props.onOpen(note),
    children: [
      ALIX.jsx("span", { className: "ax-note-text", children: note.body }),
      ALIX.jsx("span", { className: "ax-note-bubble", children: ALIX.jsx("span", { className: "ax-note-ring", children: ALIX.jsx(Avatar, { src: note.author.avatarUrl, name: note.author.fullName, size: 56 }) }) }),
      ALIX.jsx("span", { className: "ax-note-name", children: note.isMine ? "Your note" : note.author.username })
    ]
  });
}
function NotesStrip() {
  const query = useApi("notes", "/api/notes", { staleTime: 3e4 });
  const [open, setOpen] = useState(null);
  const [reply, setReply] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const action = useAction();
  const notes = query.data?.items || [];
  const mine = notes.find((note) => note.isMine);
  async function sendReply() {
    if (!reply.trim() || !open) return;
    const result = await action.run(() => ALIX.post(`/api/notes/${open.id}/reply`, { body: reply }), {
      toast: "Reply sent"
    });
    if (result) {
      setOpen(null);
      setReply("");
    }
  }
  return ALIX.jsxs("div", {
    children: [
      ALIX.jsx("div", {
        className: "ax-notes-strip",
        children: [
          ALIX.jsx("button", {
            type: "button",
            className: "ax-note",
            onClick: () => mine ? setOpen(mine) : setComposeOpen(true),
            children: [
              mine ? ALIX.jsx("span", { className: "ax-note-text", children: mine.body }) : null,
              ALIX.jsx("span", { className: "ax-note-bubble", children: ALIX.jsx("span", {
                className: mine ? "ax-note-ring" : "",
                style: mine ? void 0 : { display: "grid", placeItems: "center", width: 56, height: 56, borderRadius: 999, border: "1px dashed var(--border)" },
                children: mine ? ALIX.jsx(Avatar, { src: mine.author.avatarUrl, name: mine.author.fullName || "You", size: 56 }) : ALIX.jsx(IconPlus, { size: 20 })
              }) }),
              ALIX.jsx("span", { className: "ax-note-name", children: mine ? "Your note" : "Add note" })
            ]
          }),
          notes.filter((note) => !note.isMine).map((note) => ALIX.jsx(NoteBubble, { note, key: note.id, onOpen: setOpen }, note.id))
        ]
      }),
      open ? ALIX.jsx(Sheet, {
        title: open.isMine ? "Your note" : `@${open.author.username}'s note`,
        onClose: () => setOpen(null),
        children: [
          ALIX.jsxs("div", {
            className: "ax-card ax-card--flat",
            children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0, fontWeight: 600 }, children: open.body }),
              open.musicTitle ? ALIX.jsxs("p", { className: "ax-hint ax-row", style: { marginTop: 6 }, children: [ALIX.jsx(IconMusic, { size: 13 }), open.musicTitle] }) : null,
              ALIX.jsxs("p", { className: "ax-hint", children: [`Disappears in ${Math.max(0, Math.round((new Date(open.expiresAt).getTime() - Date.now()) / 36e5))}h`] })
            ]
          }),
          open.isMine ? ALIX.jsxs(ALIX.Fragment, {
            children: [
              ALIX.jsx(Button, {
                variant: "primary",
                block: true,
                onClick: () => {
                  setOpen(null);
                  setComposeOpen(true);
                },
                children: "New note"
              }),
              ALIX.jsx(Button, {
                variant: "danger",
                block: true,
                pending: action.pending,
                onClick: async () => {
                  await action.run(() => ALIX.del(`/api/notes/${open.id}`), { toast: "Note deleted" });
                  setOpen(null);
                },
                children: "Delete note"
              })
            ]
          }) : ALIX.jsxs(ALIX.Fragment, {
            children: [
              ALIX.jsx(ALIX.Link, {
                to: `/messages`,
                className: "ax-btn ax-btn--ghost ax-btn--block",
                children: "Open chat"
              }),
              ALIX.jsx("textarea", {
                className: "ax-textarea",
                placeholder: `Reply to @${open.author.username}\u2026`,
                value: reply,
                maxLength: 1e3,
                onChange: (event) => setReply(event.target.value)
              }),
              ALIX.jsx(Button, { variant: "primary", block: true, onClick: sendReply, pending: action.pending, disabled: !reply.trim(), children: "Send reply" }),
              ErrorLine({ error: action.error })
            ]
          })
        ]
      }) : null,
      composeOpen ? ALIX.jsx(NoteComposer, { onClose: () => setComposeOpen(false) }) : null
    ]
  });
}
function NoteComposer(props) {
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("followers");
  const [music, setMusic] = useState("");
  const action = useAction();
  async function publish() {
    const result = await action.run(() => ALIX.post("/api/notes", { body, audience, musicTitle: music }), {
      toast: "Note shared for 24 hours"
    });
    if (result) props.onClose();
  }
  return ALIX.jsx(Sheet, {
    title: "New note",
    onClose: props.onClose,
    children: [
      ALIX.jsx(Field, {
        label: "Note",
        hint: `${body.length}/60 characters \xB7 disappears after 24 hours`,
        children: ALIX.jsx("textarea", {
          className: "ax-textarea",
          maxLength: 60,
          value: body,
          autoFocus: true,
          placeholder: "What are you up to?",
          onChange: (event) => setBody(event.target.value),
          style: { minHeight: 60 }
        })
      }),
      ALIX.jsx(Field, {
        label: "Who can see it",
        children: ALIX.jsx("select", {
          className: "ax-select",
          value: audience,
          onChange: (event) => setAudience(event.target.value),
          children: ["followers", "close_friends", "everyone"].map(
            (value) => ALIX.jsx("option", { value, children: AUDIENCE_LABEL[value] }, value)
          )
        })
      }),
      ALIX.jsx(Field, {
        label: "Song (optional)",
        children: ALIX.jsx("input", {
          className: "ax-input",
          value: music,
          maxLength: 80,
          placeholder: "Track or artist",
          onChange: (event) => setMusic(event.target.value)
        })
      }),
      ALIX.jsx(Button, { variant: "primary", block: true, onClick: publish, pending: action.pending, disabled: !body.trim(), children: "Share note" }),
      ErrorLine({ error: action.error })
    ]
  });
}
function NotesPage() {
  const query = useApi("notes", "/api/notes");
  const [compose, setCompose] = useState(false);
  const [open, setOpen] = useState(null);
  const [reply, setReply] = useState("");
  const action = useAction();
  const notes = query.data?.items || [];
  async function sendReply() {
    if (!reply.trim() || !open) return;
    const result = await action.run(() => ALIX.post(`/api/notes/${open.id}/reply`, { body: reply }), { toast: "Reply sent" });
    if (result) {
      setOpen(null);
      setReply("");
    }
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, {
        title: "Notes",
        subtitle: "Short updates that vanish after a day.",
        actions: ALIX.jsx(Button, { variant: "primary", size: "sm", onClick: () => setCompose(true), children: [ALIX.jsx(IconPlus, { size: 15 }), "New note"] })
      }),
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 3 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : notes.length === 0 ? ALIX.jsx(Empty, { icon: IconNote, title: "No notes right now", description: "Notes are a low-effort way to say what you are up to." }) : ALIX.jsx("div", {
        className: "ax-card",
        children: ALIX.jsx("div", {
          className: "ax-list",
          children: notes.map(
            (note) => ALIX.jsxs("button", {
              type: "button",
              className: "ax-item",
              style: { background: "none", border: "none", textAlign: "left", cursor: "pointer", width: "100%", color: "inherit" },
              onClick: () => setOpen(note),
              children: [
                ALIX.jsx(Avatar, { src: note.author.avatarUrl, name: note.author.fullName, size: 40 }),
                ALIX.jsxs("div", {
                  className: "ax-grow",
                  children: [
                    ALIX.jsx("p", { className: "ax-body", style: { margin: 0, fontWeight: 600 }, children: note.body }),
                    ALIX.jsxs("p", { className: "ax-hint", children: [note.isMine ? "You" : `@${note.author.username}`, " \xB7 ", timeAgo(note.createdAt), note.musicTitle ? ` \xB7 ${note.musicTitle}` : ""] })
                  ]
                }),
                ALIX.jsx(IconChevron, { size: 15 })
              ]
            }, note.id)
          )
        })
      }),
      compose ? ALIX.jsx(NoteComposer, { onClose: () => setCompose(false) }) : null,
      open ? ALIX.jsx(Sheet, {
        title: open.isMine ? "Your note" : `@${open.author.username}`,
        onClose: () => setOpen(null),
        children: [
          ALIX.jsx("p", { className: "ax-body", style: { margin: 0, fontWeight: 600 }, children: open.body }),
          open.musicTitle ? ALIX.jsxs("p", { className: "ax-hint ax-row", children: [ALIX.jsx(IconMusic, { size: 13 }), open.musicTitle] }) : null,
          open.isMine ? ALIX.jsx(Button, {
            variant: "danger",
            block: true,
            pending: action.pending,
            onClick: async () => {
              await action.run(() => ALIX.del(`/api/notes/${open.id}`), { toast: "Note deleted" });
              setOpen(null);
            },
            children: "Delete note"
          }) : ALIX.jsxs(ALIX.Fragment, {
            children: [
              ALIX.jsx("textarea", {
                className: "ax-textarea",
                placeholder: "Send a reply in their DMs\u2026",
                value: reply,
                onChange: (event) => setReply(event.target.value)
              }),
              ALIX.jsx(Button, { variant: "primary", block: true, onClick: sendReply, pending: action.pending, disabled: !reply.trim(), children: "Send reply" }),
              ErrorLine({ error: action.error })
            ]
          })
        ]
      }) : null
    ]
  });
}
function SavedThumb({ media, caption, coverUrl, video }) {
  const [failed, setFailed] = useState(false);
  const source = coverUrl || media?.thumbUrl || media?.url;
  const useVideo = !coverUrl && !media?.thumbUrl && (video || media?.kind === "video");
  return ALIX.jsxs("span", { className: "ax-saved-thumb", children: [
    ALIX.jsx(video ? IconVideo : IconBookmark, { size: 24 }),
    !failed && source ? (useVideo
      ? ALIX.jsx("video", { src: source + (source.includes("#") ? "" : "#t=0.1"), muted: true, playsInline: true, preload: "metadata", onError: () => setFailed(true) })
      : ALIX.jsx("img", { src: source, alt: "", loading: "lazy", onError: () => setFailed(true) }))
      : caption ? ALIX.jsx("span", { className: "ax-saved-caption", children: caption }) : null
  ] });
}
function savedCount(items, cap, noun) {
  return items == null ? "Loading…" : `${items.length}${items.length >= cap ? "+" : ""} ${noun}${items.length === 1 ? "" : "s"}`;
}
function SavedPage() {
  const collectionsQuery = useApi("collections", "/api/collections");
  const savedQuery = useApi("saved-posts", "/api/posts/saved/me?limit=50");
  const savedVideosQuery = useApi("saved-reels", "/api/reels/saved/me?limit=100");
  const savedVideos = savedVideosQuery.data?.items || [];
  const [openId, setOpenId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [cover, setCover] = useState(null);
  const [manage, setManage] = useState(null);
  const [rename, setRename] = useState("");
  const action = useAction();
  const location2 = ALIX.useLocation();
  const addPostId = new URLSearchParams(location2.search).get("add");
  const [addOpen, setAddOpen] = useState(Boolean(addPostId));
  const [addName, setAddName] = useState("");
  const allSaved = collectionsQuery.data?.allSaved;
  const savedPosts = savedQuery.data?.items;
  const firstPost = savedPosts?.find((post) => post.media?.[0]) || savedPosts?.[0];
  const postCount = allSaved?.count == null ? (savedQuery.isError && !savedPosts ? "Unavailable" : savedCount(savedPosts, 50, "post"))
    : `${allSaved.count} ${allSaved.count === 1 ? "post" : "posts"}`;
  const videoCount = savedVideosQuery.isError && !savedVideosQuery.data ? "Unavailable" : savedCount(savedVideosQuery.data?.items, 100, "video");
  const collections = collectionsQuery.data?.items || [];
  const openCollection = collections.find((item) => item.id === openId);
  const detailQuery = useApi("collection", `/api/collections/${openId}`, { enabled: Boolean(openId) && openId !== "all" && openId !== "videos" });
  const postsQuery = openId === "all" ? savedQuery : detailQuery;
  const posts = postsQuery.data?.items || [];
  async function createCollection() {
    if (!name.trim()) return;
    await action.run(() => ALIX.post("/api/collections", { name, coverMediaId: cover?.id }), {
      toast: "Collection created",
      after: () => {
        setCreateOpen(false);
        setName("");
        setCover(null);
      }
    });
  }
  async function removePost(post) {
    if (openId === "all") {
      await action.run(() => ALIX.del(`/api/posts/${post.id}/save`), { toast: "Removed from saved" });
      return;
    }
    await action.run(() => ALIX.del(`/api/collections/${openId}/posts/${post.id}`), { toast: "Removed from collection" });
  }
  if (openId === "videos") {
    return ALIX.jsxs("div", {
      className: "ax-page",
      children: [
        ALIX.jsx(TopBar, {
          title: "Saved videos",
          subtitle: videoCount,
          back: () => setOpenId(null)
        }),
        savedVideosQuery.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : savedVideosQuery.isError && !savedVideosQuery.data ? ALIX.jsx(QueryFailure, { query: savedVideosQuery }) : savedVideos.length === 0 ? ALIX.jsx(Empty, { icon: IconVideo, title: "No saved videos yet", description: "Save a reel or video from its menu to keep it here." }) : ALIX.jsx("div", {
          className: "ax-grid",
          children: savedVideos.map((video) => ALIX.jsxs("div", { className: "ax-cell", children: [
            ALIX.jsx(ALIX.Link, { to: `/reels/${video.id}`, children: ALIX.jsx(SavedThumb, { media: video.media, caption: video.caption, video: true }) }),
            ALIX.jsx("button", {
              type: "button",
              className: "ax-cell-badge",
              "aria-label": "Remove from saved videos",
              style: { border: "none", cursor: "pointer" },
              onClick: async () => {
                const result = await action.run(() => ALIX.post(`/api/reels/${video.id}/save`), { toast: "Removed from saved videos" });
                if (result) savedVideosQuery.refetch();
              },
              children: ALIX.jsx(IconClose, { size: 12 })
            })
          ] }, video.id))
        }),
        ErrorLine({ error: action.error })
      ]
    });
  }
  if (openId) {
    return ALIX.jsxs("div", {
      className: "ax-page",
      children: [
        ALIX.jsx(TopBar, {
          title: openId === "all" ? "All saved" : openCollection?.name || "Collection",
          subtitle: openId === "all" ? postCount : savedCount(postsQuery.data?.items, Infinity, "post"),
          back: () => setOpenId(null),
          actions: openId !== "all" ? ALIX.jsx(IconButton, { icon: IconMore, label: "Collection options", onClick: () => {
            setManage(openCollection);
            setRename(openCollection.name);
          } }) : null
        }),
        postsQuery.isError && !postsQuery.data ? ALIX.jsx(QueryFailure, { query: postsQuery }) : postsQuery.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : posts.length === 0 ? ALIX.jsx(Empty, { icon: IconBookmark, title: "Nothing saved here", description: "Save a post from its menu to keep it here." }) : ALIX.jsx("div", {
          className: "ax-grid",
          children: posts.map(
            (post) => ALIX.jsxs("div", { className: "ax-cell", children: [
              ALIX.jsx(ALIX.Link, { to: `/p/${post.id}`, children: ALIX.jsx(SavedThumb, { media: post.media?.[0], caption: post.caption }) }),
              ALIX.jsx("button", {
                type: "button",
                className: "ax-cell-badge",
                "aria-label": "Remove from saved",
                style: { border: "none", cursor: "pointer" },
                onClick: () => removePost(post),
                children: ALIX.jsx(IconClose, { size: 12 })
              })
            ] }, post.id)
          )
        }),
        ErrorLine({ error: action.error }),
        manage ? ALIX.jsx(Sheet, {
          title: "Collection",
          onClose: () => setManage(null),
          children: [
            ALIX.jsx(Field, {
              label: "Name",
              children: ALIX.jsx("input", { className: "ax-input", value: rename, maxLength: 40, onChange: (event) => setRename(event.target.value) })
            }),
            ALIX.jsx(Button, {
              variant: "primary",
              block: true,
              pending: action.pending,
              disabled: !rename.trim(),
              onClick: async () => {
                const result = await action.run(() => ALIX.api(`/api/collections/${manage.id}`, { method: "PATCH", body: { name: rename } }), { toast: "Renamed" });
                if (result) setManage(null);
              },
              children: "Save name"
            }),
            ALIX.jsx(Button, {
              variant: "danger",
              block: true,
              pending: action.pending,
              onClick: async () => {
                if (!window.confirm(`Delete \u201C${manage.name}\u201D? Saved posts stay in All saved.`)) return;
                const result = await action.run(() => ALIX.del(`/api/collections/${manage.id}`), { toast: "Collection deleted" });
                if (result) {
                  setManage(null);
                  setOpenId(null);
                }
              },
              children: "Delete collection"
            }),
            ErrorLine({ error: action.error })
          ]
        }) : null
      ]
    });
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, {
        title: "Saved",
        subtitle: "Everything you keep, organised.",
        actions: ALIX.jsx(Button, { variant: "primary", size: "sm", onClick: () => setCreateOpen(true), children: [ALIX.jsx(IconPlus, { size: 15 }), "New"] })
      }),
      collectionsQuery.isError ? ALIX.jsx(QueryFailure, { query: collectionsQuery }) : null,
      ALIX.jsx("div", {
        className: "ax-grid ax-grid--2",
        children: [
          ALIX.jsxs("button", {
            type: "button",
            className: "ax-card",
            style: { padding: 0, overflow: "hidden", textAlign: "left", cursor: "pointer", color: "inherit" },
            onClick: () => setOpenId("all"),
            children: [
              ALIX.jsx(SavedThumb, { key: allSaved?.coverUrl || firstPost?.id, coverUrl: allSaved?.coverUrl, media: firstPost?.media?.[0], caption: firstPost?.caption }),
              ALIX.jsxs("span", { style: { display: "block", padding: "9px 11px" }, children: [
                ALIX.jsx("span", { className: "ax-body", style: { display: "block", fontWeight: 600 }, children: "All saved" }),
                ALIX.jsx("span", { className: "ax-hint", children: postCount })
              ] })
            ]
          }),
          ALIX.jsxs("button", {
            type: "button",
            className: "ax-card",
            style: { padding: 0, overflow: "hidden", textAlign: "left", cursor: "pointer", color: "inherit", border: "none" },
            onClick: () => setOpenId("videos"),
            children: [
              ALIX.jsx(SavedThumb, { key: savedVideos[0]?.id, media: savedVideos[0]?.media, caption: savedVideos[0]?.caption, video: true }),
              ALIX.jsxs("span", { style: { display: "block", padding: "9px 11px" }, children: [
                ALIX.jsx("span", { className: "ax-body", style: { display: "block", fontWeight: 600 }, children: "Saved videos" }),
                ALIX.jsx("span", { className: "ax-hint", children: videoCount })
              ] })
            ]
          }),
          collections.map(
            (collection) => ALIX.jsxs("div", { className: "ax-card", style: { padding: 0, overflow: "hidden" }, children: [
              ALIX.jsx("button", {
                type: "button",
                style: { display: "block", width: "100%", padding: 0, border: "none", background: "none", cursor: "pointer" },
                onClick: () => setOpenId(collection.id),
                children: ALIX.jsx("span", {
                  style: { display: "block", aspectRatio: "4 / 3", background: "var(--surface-2)", overflow: "hidden" },
                  children: ALIX.jsxs("span", { style: { position: "relative", display: "grid", placeItems: "center", height: "100%", color: "var(--text-subtle)" }, children: [
                    ALIX.jsx(IconBookmark, { size: 26 }),
                    collection.coverUrl ? ALIX.jsx("img", { src: collection.coverUrl, alt: "", style: { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }, onError: (event) => {
                      event.currentTarget.style.display = "none";
                    } }) : null
                  ] })
                })
              }),
              ALIX.jsxs("span", { style: { display: "flex", alignItems: "center", padding: "9px 11px" }, children: [
                ALIX.jsxs("button", {
                  type: "button",
                  onClick: () => setOpenId(collection.id),
                  style: { flex: 1, textAlign: "left", border: "none", background: "none", padding: 0, cursor: "pointer", color: "inherit" },
                  children: [
                    ALIX.jsx("span", { className: "ax-body", style: { display: "block", fontWeight: 600 }, children: collection.name }),
                    ALIX.jsx("span", { className: "ax-hint", children: `${collection.count} ${collection.count === 1 ? "post" : "posts"}` })
                  ]
                }),
                ALIX.jsx("button", {
                  type: "button",
                  "aria-label": `Options for ${collection.name}`,
                  className: "ax-iconbtn",
                  style: { width: 26, height: 26 },
                  onClick: () => {
                    setManage(collection);
                    setRename(collection.name);
                  },
                  children: ALIX.jsx(IconMore, { size: 15 })
                })
              ] })
            ] }, collection.id)
          )
        ]
      }),
      addOpen && addPostId ? ALIX.jsx(Sheet, {
        title: "Save to collection",
        onClose: () => setAddOpen(false),
        children: [
          collections.length > 0 ? ALIX.jsx("div", {
            className: "ax-list",
            children: collections.map(
              (collection) => ALIX.jsx("button", {
                type: "button",
                className: "ax-item",
                style: { background: "none", border: "none", borderBottom: "1px solid var(--border)", width: "100%", textAlign: "left", cursor: "pointer", color: "inherit" },
                onClick: async () => {
                  const result = await action.run(
                    () => ALIX.post(`/api/collections/${collection.id}/posts`, { postId: addPostId }),
                    { toast: `Saved to ${collection.name}` }
                  );
                  if (result) setAddOpen(false);
                },
                children: [
                  collection.coverUrl ? ALIX.jsx("img", { src: collection.coverUrl, alt: "", style: { width: 40, height: 40, borderRadius: 8, objectFit: "cover" } }) : ALIX.jsx("span", { style: { width: 40, height: 40, borderRadius: 8, background: "var(--surface-2)" } }),
                  ALIX.jsxs("span", { className: "ax-grow", children: [
                    ALIX.jsx("span", { className: "ax-body", style: { display: "block", fontWeight: 600 }, children: collection.name }),
                    ALIX.jsx("span", { className: "ax-hint", children: `${collection.count} ${collection.count === 1 ? "post" : "posts"}` })
                  ] }),
                  ALIX.jsx(IconChevron, { size: 15 })
                ]
              }, collection.id)
            )
          }) : ALIX.jsx("p", { className: "ax-hint", children: "Create your first collection below." }),
          ALIX.jsxs("div", { className: "ax-row", children: [
            ALIX.jsx("input", {
              className: "ax-input",
              value: addName,
              maxLength: 40,
              placeholder: "New collection name",
              onChange: (event) => setAddName(event.target.value)
            }),
            ALIX.jsx(Button, {
              size: "sm",
              variant: "primary",
              pending: action.pending,
              disabled: !addName.trim(),
              onClick: async () => {
                const created = await action.run(() => ALIX.post("/api/collections", { name: addName }), {});
                if (!created?.collection?.id) return;
                const saved = await action.run(
                  () => ALIX.post(`/api/collections/${created.collection.id}/posts`, { postId: addPostId }),
                  { toast: `Saved to ${addName}` }
                );
                if (saved) {
                  setAddName("");
                  setAddOpen(false);
                }
              },
              children: "Create"
            })
          ] }),
          ALIX.jsx(Button, {
            variant: "ghost",
            block: true,
            pending: action.pending,
            onClick: async () => {
              const result = await action.run(() => ALIX.post(`/api/posts/${addPostId}/save`), { toast: "Saved" });
              if (result) setAddOpen(false);
            },
            children: "Just save it"
          }),
          ErrorLine({ error: action.error })
        ]
      }) : null,
      createOpen ? ALIX.jsx(Sheet, {
        title: "New collection",
        onClose: () => setCreateOpen(false),
        children: [
          ALIX.jsx(Field, {
            label: "Name",
            children: ALIX.jsx("input", { className: "ax-input", value: name, maxLength: 40, placeholder: "Weekend recipes", onChange: (event) => setName(event.target.value) })
          }),
          ALIX.jsx(Field, {
            label: "Cover (optional)",
            children: ALIX.jsx(MediaPicker, { accept: "image/*", purpose: "post", onReady: setCover, onError: action.setError })
          }),
          ALIX.jsx(Button, { variant: "primary", block: true, onClick: createCollection, pending: action.pending, disabled: !name.trim(), children: "Create" }),
          ErrorLine({ error: action.error })
        ]
      }) : null
    ]
  });
}
function AnswerSheet(props) {
  const query = useApi("answers", `/api/questions/${props.question.id}/responses`, { enabled: props.open });
  const action = useAction();
  const answers = query.data?.items || [];
  return ALIX.jsx(Sheet, {
    title: "Answers",
    onClose: props.onClose,
    children: [
      ALIX.jsx("p", { className: "ax-body", style: { margin: 0, fontWeight: 600 }, children: props.question.prompt }),
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : answers.length === 0 ? ALIX.jsx(Empty, { icon: IconQuestion, title: "No answers yet", description: "Share the question from your profile to collect answers." }) : ALIX.jsx("div", {
        className: "ax-list",
        children: answers.map(
          (answer) => ALIX.jsxs("div", { className: "ax-item", style: { alignItems: "flex-start" }, children: [
            answer.author ? ALIX.jsx(Avatar, { src: answer.author.avatarUrl, name: answer.author.fullName, size: 34 }) : ALIX.jsx(Avatar, { name: "A", size: 34 }),
            ALIX.jsxs("div", { className: "ax-grow", children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: answer.body }),
              ALIX.jsxs("p", { className: "ax-hint", children: [answer.author ? `@${answer.author.username}` : "Anonymous", " \xB7 ", timeAgo(answer.createdAt)] }),
              ALIX.jsxs("div", { className: "ax-row", style: { marginTop: 6 }, children: [
                ALIX.jsx(Button, {
                  size: "sm",
                  variant: answer.isShared ? "primary" : "ghost",
                  pending: action.pending,
                  onClick: () => action.run(() => ALIX.post(`/api/questions/responses/${answer.id}/share`), { toast: answer.isShared ? "Answer hidden" : "Answer shared on your profile" }),
                  children: answer.isShared ? "Shared" : "Share"
                }),
                ALIX.jsx(Button, {
                  size: "sm",
                  variant: "danger",
                  pending: action.pending,
                  onClick: () => action.run(() => ALIX.del(`/api/questions/responses/${answer.id}`), { toast: "Answer deleted" }),
                  children: "Delete"
                })
              ] })
            ] })
          ] }, answer.id)
        )
      }),
      ErrorLine({ error: action.error })
    ]
  });
}
function QuestionsPage() {
  const query = useApi("my-questions", "/api/questions/me");
  const me = useApi("me", "/api/users/me");
  const [compose, setCompose] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [anonymous, setAnonymous] = useState(true);
  const [expiry, setExpiry] = useState("0");
  const [viewing, setViewing] = useState(null);
  const action = useAction();
  const questions = query.data?.items || [];
  const username = me.data?.profile?.username;
  async function create() {
    if (!prompt.trim()) return;
    await action.run(
      () => ALIX.post("/api/questions", { prompt, allowAnonymous: anonymous, expiresInHours: Number(expiry) }),
      { toast: "Question published", after: () => {
        setCompose(false);
        setPrompt("");
      } }
    );
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, {
        title: "Questions",
        subtitle: "Ask your followers anything.",
        actions: ALIX.jsx(Button, { variant: "primary", size: "sm", onClick: () => setCompose(true), children: [ALIX.jsx(IconPlus, { size: 15 }), "Ask"] })
      }),
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 3 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : questions.length === 0 ? ALIX.jsx(Empty, {
        icon: IconQuestion,
        title: "No questions yet",
        description: "Publish a question card and answers land here, privately.",
        action: ALIX.jsx(Button, { variant: "primary", onClick: () => setCompose(true), children: "Ask a question" })
      }) : ALIX.jsx("div", {
        className: "ax-stack",
        children: questions.map(
          (question) => ALIX.jsxs("div", { className: "ax-card ax-stack", children: [
            ALIX.jsxs("div", { className: "ax-row", children: [
              ALIX.jsx("span", { className: question.isOpen ? "ax-chip" : "ax-chip ax-chip--plain", children: question.isOpen ? "Open" : "Closed" }),
              question.allowAnonymous ? ALIX.jsx("span", { className: "ax-chip ax-chip--plain", children: "Anonymous on" }) : null,
              ALIX.jsx("span", { className: "ax-spacer" }),
              ALIX.jsx("span", { className: "ax-hint", children: timeAgo(question.createdAt) })
            ] }),
            ALIX.jsx("p", { className: "ax-title--sm", style: { margin: 0 }, children: question.prompt }),
            ALIX.jsxs("div", { className: "ax-row", children: [
              ALIX.jsxs("button", {
                type: "button",
                className: "ax-btn ax-btn--sm",
                onClick: () => setViewing(question),
                children: [`${question.responseCount} ${question.responseCount === 1 ? "answer" : "answers"}`]
              }),
              ALIX.jsx(Button, {
                size: "sm",
                variant: "ghost",
                pending: action.pending,
                onClick: () => action.run(() => ALIX.api(`/api/questions/${question.id}`, { method: "PATCH", body: { isOpen: !question.isOpen } }), { toast: question.isOpen ? "Responses turned off" : "Responses turned on" }),
                children: question.isOpen ? "Close" : "Reopen"
              }),
              ALIX.jsx("span", { className: "ax-spacer" }),
              ALIX.jsx(IconButton, {
                icon: IconTrash,
                label: "Delete question",
                onClick: () => {
                  if (!window.confirm("Delete this question and its answers?")) return;
                  action.run(() => ALIX.del(`/api/questions/${question.id}`), { toast: "Question deleted" });
                }
              })
            ] }),
            username ? ALIX.jsx(Button, {
              size: "sm",
              variant: "ghost",
              block: true,
              onClick: () => {
                const url = `${location.origin}/u/${username}/questions`;
                navigator.clipboard?.writeText(url);
                ALIX.toast("Ask link copied");
              },
              children: "Copy ask-me link"
            }) : null
          ] }, question.id)
        )
      }),
      ErrorLine({ error: action.error }),
      compose ? ALIX.jsx(Sheet, {
        title: "Ask your followers",
        onClose: () => setCompose(false),
        children: [
          ALIX.jsx(Field, {
            label: "Question",
            hint: "Shown on your profile and in your question card.",
            children: ALIX.jsx("textarea", {
              className: "ax-textarea",
              maxLength: 140,
              value: prompt,
              placeholder: "What is one thing you wish you knew earlier?",
              onChange: (event) => setPrompt(event.target.value)
            })
          }),
          ALIX.jsxs("div", { className: "ax-row", children: [
            ALIX.jsxs("div", { className: "ax-grow", children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: "Allow anonymous answers" }),
              ALIX.jsx("p", { className: "ax-hint", children: "You will never see who wrote them." })
            ] }),
            ALIX.jsx("button", {
              type: "button",
              role: "switch",
              "aria-checked": anonymous,
              className: "ax-switch",
              "aria-label": "Allow anonymous answers",
              onClick: () => setAnonymous((value) => !value)
            })
          ] }),
          ALIX.jsx(Field, {
            label: "Close after",
            children: ALIX.jsx("select", {
              className: "ax-select",
              value: expiry,
              onChange: (event) => setExpiry(event.target.value),
              children: [
                ALIX.jsx("option", { value: "0", children: "Never" }),
                ALIX.jsx("option", { value: "24", children: "24 hours" }),
                ALIX.jsx("option", { value: "72", children: "3 days" }),
                ALIX.jsx("option", { value: "168", children: "7 days" })
              ]
            })
          }),
          ALIX.jsx(Button, { variant: "primary", block: true, onClick: create, pending: action.pending, disabled: !prompt.trim(), children: "Publish question" }),
          ErrorLine({ error: action.error })
        ]
      }) : null,
      viewing ? ALIX.jsx(AnswerSheet, { question: viewing, open: true, onClose: () => setViewing(null) }) : null
    ]
  });
}
function ProfileQuestions() {
  const params = ALIX.useParams();
  const username = params.username;
  const query = useApi("profile-questions", `/api/questions/user/${username}`);
  const profile = useApi("profile", `/api/profile/${username}`);
  const [answering, setAnswering] = useState(null);
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [sharedView, setSharedView] = useState(null);
  const action = useAction();
  const questions = query.data?.items || [];
  const isSelf = profile.data?.isSelf;
  async function answer() {
    if (!body.trim() || !answering) return;
    const result = await action.run(
      () => ALIX.post(`/api/questions/${answering.id}/responses`, { body, anonymous }),
      { toast: "Answer sent" }
    );
    if (result) {
      setAnswering(null);
      setBody("");
      setAnonymous(false);
    }
  }
  const sharedQuery = useApi("shared-answers", `/api/questions/${sharedView?.id}/responses`, { enabled: Boolean(sharedView) });
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, {
        title: `@${username}`,
        subtitle: "Ask a question",
        back: () => history.back()
      }),
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : questions.length === 0 ? ALIX.jsx(Empty, { icon: IconQuestion, title: "No open questions", description: isSelf ? "Publish a question from your Questions page." : "Check back soon." }) : ALIX.jsx("div", {
        className: "ax-stack",
        children: questions.map(
          (question) => ALIX.jsxs("div", { className: "ax-card ax-stack", children: [
            ALIX.jsx("p", { className: "ax-title--sm", style: { margin: 0 }, children: question.prompt }),
            ALIX.jsxs("p", { className: "ax-hint", children: [question.responseCount, " answers \xB7 ", timeAgo(question.createdAt)] }),
            ALIX.jsxs("div", { className: "ax-row", children: [
              isSelf ? ALIX.jsx(ALIX.Link, { to: "/questions", className: "ax-btn ax-btn--sm", children: "Manage" }) : ALIX.jsx(Button, { size: "sm", variant: "primary", onClick: () => setAnswering(question), children: "Answer" }),
              question.responseCount > 0 ? ALIX.jsx(Button, { size: "sm", variant: "ghost", onClick: () => setSharedView(question), children: "Shared answers" }) : null
            ] })
          ] }, question.id)
        )
      }),
      answering ? ALIX.jsx(Sheet, {
        title: "Your answer",
        onClose: () => setAnswering(null),
        children: [
          ALIX.jsx("p", { className: "ax-body", style: { margin: 0, fontWeight: 600 }, children: answering.prompt }),
          ALIX.jsx("textarea", {
            className: "ax-textarea",
            maxLength: 600,
            value: body,
            onChange: (event) => setBody(event.target.value),
            placeholder: "Type your answer\u2026"
          }),
          answering.allowAnonymous ? ALIX.jsxs("div", { className: "ax-row", children: [
            ALIX.jsxs("div", { className: "ax-grow", children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: "Answer anonymously" }),
              ALIX.jsx("p", { className: "ax-hint", children: "Your name stays hidden." })
            ] }),
            ALIX.jsx("button", {
              type: "button",
              role: "switch",
              "aria-checked": anonymous,
              className: "ax-switch",
              "aria-label": "Answer anonymously",
              onClick: () => setAnonymous((value) => !value)
            })
          ] }) : null,
          ALIX.jsx(Button, { variant: "primary", block: true, onClick: answer, pending: action.pending, disabled: !body.trim(), children: "Send answer" }),
          ErrorLine({ error: action.error })
        ]
      }) : null,
      sharedView ? ALIX.jsx(Sheet, {
        title: "Shared answers",
        onClose: () => setSharedView(null),
        children: sharedQuery.isPending ? ALIX.jsx(SkeletonList, { rows: 1 }) : sharedQuery.isError && !sharedQuery.data ? ALIX.jsx(QueryFailure, { query: sharedQuery }) : (sharedQuery.data?.items || []).length === 0 ? ALIX.jsx(Empty, { icon: IconQuestion, title: "Nothing shared yet", description: "The owner has not shared any answers." }) : ALIX.jsx("div", {
          className: "ax-stack",
          children: (sharedQuery.data?.items || []).map(
            (answer2) => ALIX.jsxs("div", { className: "ax-card ax-card--flat", children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: answer2.body }),
              ALIX.jsxs("p", { className: "ax-hint", children: [answer2.author ? `@${answer2.author.username}` : "Anonymous", " \xB7 ", timeAgo(answer2.createdAt)] })
            ] }, answer2.id)
          )
        })
      }) : null
    ]
  });
}
function PostMini(props) {
  const post = props.post;
  const year = new Date(post.createdAt).getUTCFullYear();
  return ALIX.jsxs("div", {
    className: "ax-card",
    style: { padding: 0, overflow: "hidden" },
    children: [
      ALIX.jsx(ALIX.Link, {
        to: `/p/${post.id}`,
        style: { display: "block" },
        children: ALIX.jsxs("div", { style: { position: "relative", background: "var(--surface-2)" }, children: [
          post.media?.[0] ? ALIX.jsx(MediaThumb, { media: post.media[0] }) : ALIX.jsx("div", {
            style: { padding: "22px 14px 26px", minHeight: 108 },
            children: ALIX.jsx("p", { className: "ax-body", style: { margin: 0, display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }, children: post.caption || "Text post" })
          }),
          post.media?.[0] ? ALIX.jsx("span", { className: "ax-year-tag", style: { position: "absolute", top: 8, left: 8 }, children: year }) : null
        ] })
      }),
      ALIX.jsxs("div", { style: { padding: "8px 11px" }, children: [
        post.media?.[0] && post.caption ? ALIX.jsx("p", { className: "ax-small ax-truncate", style: { margin: 0 }, children: post.caption }) : null,
        ALIX.jsxs("div", { className: "ax-row", style: { marginTop: 6, gap: 6 }, children: [
          ALIX.jsx("span", {
            className: "ax-hint ax-grow",
            style: { whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
            children: dayLabel(post.createdAt)
          }),
          props.onReshare ? ALIX.jsxs("button", {
            type: "button",
            className: "ax-btn ax-btn--sm",
            style: { flexShrink: 0 },
            disabled: props.pending,
            onClick: () => props.onReshare(post),
            children: [ALIX.jsx(IconRepost, { size: 13 }), "Reshare"]
          }) : null
        ] })
      ] })
    ]
  });
}
function MemoriesPage() {
  const today = useApi("memories", "/api/insights/memories");
  const archive = useApi("memories-all", "/api/insights/memories/all");
  const [settings, setSettings] = useState(false);
  const action = useAction();
  const items = today.data?.items || [];
  const groups = archive.data?.groups || [];
  const enabled = today.data?.enabled !== false && archive.data?.enabled !== false;
  async function reshare(post) {
    await action.run(() => ALIX.post(`/api/insights/memories/${post.id}/reshare`), { toast: "Memory reshared" });
  }
  function monthName(dayKey) {
    const [month, day] = dayKey.split("-").map(Number);
    return new Date(Date.UTC(2e3, month - 1, day)).toLocaleDateString(void 0, { month: "long", day: "numeric" });
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, {
        title: "Memories",
        subtitle: "Moments from your earlier years on ALIX.",
        actions: ALIX.jsx(IconButton, { icon: IconSettings, label: "Memory settings", onClick: () => setSettings(true) })
      }),
      today.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : today.isError && !today.data ? ALIX.jsx(QueryFailure, { query: today }) : !enabled ? ALIX.jsx(Empty, { icon: IconClock, title: "Memories are off", description: "Turn them back on to see what you posted on this day.", action: ALIX.jsx(Button, { variant: "primary", onClick: () => action.run(() => ALIX.api("/api/insights/memories/preferences", { method: "PUT", body: { enabled: true } }), { toast: "Memories turned on" }), children: "Turn on" }) }) : ALIX.jsxs(ALIX.Fragment, {
        children: [
          items.length > 0 ? ALIX.jsxs("section", {
            children: [
              ALIX.jsxs("div", { className: "ax-head", children: [
                ALIX.jsx("h2", { className: "ax-title--sm", children: "On this day" }),
                ALIX.jsx("span", { className: "ax-spacer" }),
                ALIX.jsx(Button, {
                  size: "sm",
                  variant: "ghost",
                  onClick: () => action.run(() => ALIX.post("/api/insights/memories/hide", { dayKey: today.data.dateKey }), { toast: "Hidden for today" }),
                  children: "Hide today"
                })
              ] }),
              ALIX.jsx("div", { className: "ax-grid ax-grid--2", style: { marginTop: 10 }, children: items.map(
                (post) => ALIX.jsx(PostMini, { post, key: post.id, onReshare: reshare, pending: action.pending }, post.id)
              ) })
            ]
          }) : ALIX.jsx(Empty, { icon: IconClock, title: "Nothing from this day", description: "Your memories will show up here once you have a few years of posts." }),
          groups.length > 0 ? ALIX.jsxs("section", {
            className: "ax-stack",
            children: [
              ALIX.jsx("h2", { className: "ax-title--sm", style: { marginTop: 6 }, children: "The archive" }),
              groups.slice(0, 24).map(
                (group) => ALIX.jsxs("div", { className: "ax-memories-group", children: [
                  ALIX.jsx("div", { className: "ax-memories-day", children: [
                    ALIX.jsx("span", { children: monthName(group.dayKey) }),
                    ALIX.jsx("span", { className: "ax-subtle", style: { textTransform: "none", letterSpacing: 0 }, children: group.years.join(" \xB7 ") })
                  ] }),
                  ALIX.jsx("div", { className: "ax-grid", children: group.items.map(
                    (post) => ALIX.jsx("span", { className: "ax-cell", children: ALIX.jsx(ALIX.Link, { to: `/p/${post.id}`, children: ALIX.jsx(MediaThumb, { media: post.media?.[0] }) }) }, post.id)
                  ) })
                ] }, group.dayKey)
              )
            ]
          }) : null
        ]
      }),
      ErrorLine({ error: action.error }),
      settings ? ALIX.jsx(Sheet, {
        title: "Memories settings",
        onClose: () => setSettings(false),
        children: [
          ALIX.jsxs("div", { className: "ax-row", children: [
            ALIX.jsxs("div", { className: "ax-grow", children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: "Show memories" }),
              ALIX.jsx("p", { className: "ax-hint", children: "You can hide individual days at any time." })
            ] }),
            ALIX.jsx("button", {
              type: "button",
              role: "switch",
              "aria-checked": enabled,
              className: "ax-switch",
              "aria-label": "Show memories",
              onClick: () => action.run(() => ALIX.api("/api/insights/memories/preferences", { method: "PUT", body: { enabled: !enabled } }), { toast: !enabled ? "Memories turned on" : "Memories turned off" })
            })
          ] }),
          ALIX.jsx("p", { className: "ax-hint", children: "Deleted posts never appear in memories." })
        ]
      }) : null
    ]
  });
}
const WRAPPED_THEMES = ["#48e0b0", "#2563eb", "#16c784", "#8b5cf6"];
function WrappedYears() {
  const query = useApi("wrapped-years", "/api/insights/wrapped/years");
  const years = query.data?.years || [];
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, { title: "ALIX Wrapped", subtitle: "Your year, in numbers." }),
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : years.length === 0 ? ALIX.jsx(Empty, { icon: IconSparkle, title: "No recap yet", description: "Post, like and share for a while and your Wrapped will build itself." }) : ALIX.jsx("div", {
        className: "ax-stack",
        children: years.map(
          (entry) => ALIX.jsx(ALIX.Link, {
            to: `/wrapped/${entry.year}`,
            className: "ax-card ax-row",
            style: { textDecoration: "none", color: "inherit", background: "linear-gradient(120deg, #101b35, #17325c)", border: "none" },
            children: [
              ALIX.jsx("span", { style: { display: "grid", placeItems: "center", width: 46, height: 46, borderRadius: 12, background: "rgba(72,224,176,0.16)", color: "#48e0b0" }, children: ALIX.jsx(IconSparkle, { size: 22 }) }),
              ALIX.jsxs("span", { className: "ax-grow", children: [
                ALIX.jsx("span", { style: { display: "block", color: "#fff", fontWeight: 700 }, children: `${entry.year} Wrapped` }),
                ALIX.jsx("span", { style: { display: "block", fontSize: "0.75rem", color: "#9fb0d0" }, children: "Tap to replay your recap" })
              ] }),
              ALIX.jsx(IconChevron, { size: 16, style: { color: "#9fb0d0" } })
            ]
          }, entry.year)
        )
      })
    ]
  });
}
function WrappedCardPage() {
  const params = ALIX.useParams();
  const query = useApi("wrapped-card", `/api/insights/wrapped/card/${params.token}`);
  const data = query.data;
  return ALIX.jsx("div", {
    className: "ax-wrapped",
    children: ALIX.jsxs("div", {
      className: "ax-wrapped-stage",
      children: [
        data ? ALIX.jsxs("div", { className: "ax-wrapped-card", children: [
          ALIX.jsx("p", { className: "ax-wrapped-kicker", children: `ALIX Wrapped ${data.year}` }),
          ALIX.jsx(Avatar, { src: data.author?.avatarUrl, name: data.author?.fullName, size: 76 }),
          ALIX.jsx("p", { className: "ax-wrapped-label", children: data.author?.fullName }),
          ALIX.jsx("p", { className: "ax-wrapped-note", children: `${data.stats?.[0]?.value ?? 0} ${data.stats?.[0]?.label ?? "moments"}` }),
          ALIX.jsx(ALIX.Link, { to: "/wrapped", className: "ax-wrapped-cta ax-wrapped-cta--primary", style: { display: "grid", placeItems: "center", textDecoration: "none", maxWidth: 260 }, children: "See your own Wrapped" })
        ] }) : ALIX.jsx(Spinner, { size: 26 })
      ]
    })
  });
}
function WrappedReel() {
  const params = ALIX.useParams();
  const navigate = ALIX.useNavigate();
  const year = params.year ? Number(params.year) : (/* @__PURE__ */ new Date()).getUTCFullYear();
  const query = useApi("wrapped", `/api/insights/wrapped/${year}`);
  const [index, setIndex] = useState(0);
  const [sharing, setSharing] = useState(false);
  const data = query.data;
  const slides = useMemo(() => {
    if (!data) return [];
    const list = [{ kind: "intro" }];
    (data.stats || []).forEach((stat) => list.push({ kind: "stat", stat }));
    if (data.highlight) list.push({ kind: "highlight", highlight: data.highlight });
    if (data.friends?.length) list.push({ kind: "friends", friends: data.friends });
    list.push({ kind: "outro" });
    return list;
  }, [data]);
  useEffect(() => {
    if (slides.length === 0) return;
    const timer = window.setTimeout(() => {
      setIndex((value) => value + 1 < slides.length ? value + 1 : value);
    }, 6200);
    return () => window.clearTimeout(timer);
  }, [index, slides.length]);
  const slide = slides[index];
  async function share() {
    setSharing(true);
    try {
      const result = await ALIX.post(`/api/insights/wrapped/${year}/share`);
      const url = `${location.origin}/wrapped/card/${result.token}`;
      if (navigator.share) {
        await navigator.share({ title: `My ${year} ALIX Wrapped`, url }).catch(() => {
        });
      } else {
        await navigator.clipboard?.writeText(url);
        ALIX.toast("Link copied");
      }
    } catch (err) {
      ALIX.toast(err?.message || "Could not share");
    } finally {
      setSharing(false);
    }
  }
  return ALIX.jsxs("div", {
    className: "ax-wrapped",
    children: [
      ALIX.jsxs("div", { className: "ax-wrapped-head", children: [
        ALIX.jsx("strong", { style: { fontSize: "0.8125rem", letterSpacing: "0.16em" }, children: "ALIX WRAPPED" }),
        ALIX.jsx("span", { style: { flex: 1 } }),
        ALIX.jsx("button", {
          type: "button",
          onClick: () => navigate("/wrapped"),
          "aria-label": "Close",
          style: { background: "none", border: "none", color: "#fff", cursor: "pointer" },
          children: ALIX.jsx(IconClose, { size: 20 })
        })
      ] }),
      ALIX.jsx("div", {
        className: "ax-wrapped-bars",
        children: slides.map(
          (entry, position) => ALIX.jsx("span", {
            className: position < index ? "is-done" : position === index ? "is-on" : "",
            children: ALIX.jsx("i", { key: `b${position}` })
          }, `bar${position}`)
        )
      }),
      ALIX.jsx("div", {
        className: "ax-wrapped-stage",
        onClick: (event) => {
          const half = event.currentTarget.getBoundingClientRect().width / 2;
          const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
          if (x > half) setIndex((value) => Math.min(value + 1, slides.length - 1));
          else setIndex((value) => Math.max(value - 1, 0));
        },
        children: query.isPending ? ALIX.jsx(Spinner, { size: 26 }) : !data?.hasData ? ALIX.jsxs("div", { className: "ax-wrapped-card", children: [
          ALIX.jsx("p", { className: "ax-wrapped-kicker", children: year }),
          ALIX.jsx("p", { className: "ax-wrapped-label", children: "Not enough activity yet" }),
          ALIX.jsx("p", { className: "ax-wrapped-note", children: "Post something and come back \u2014 Wrapped only shows numbers that really happened." })
        ] }) : slide?.kind === "intro" ? ALIX.jsxs("div", { className: "ax-wrapped-card", children: [
          ALIX.jsx(Avatar, { src: data.author?.avatarUrl, name: data.author?.fullName, size: 84 }),
          ALIX.jsx("p", { className: "ax-wrapped-kicker", children: `Your ${year}` }),
          ALIX.jsx("p", { className: "ax-wrapped-number", children: year }),
          ALIX.jsx("p", { className: "ax-wrapped-label", children: `@${data.author?.username}` }),
          ALIX.jsx("p", { className: "ax-wrapped-note", children: "Tap to move through your year." })
        ] }) : slide?.kind === "stat" ? ALIX.jsxs("div", { className: "ax-wrapped-card", children: [
          ALIX.jsx("p", { className: "ax-wrapped-kicker", children: slide.stat.label }),
          ALIX.jsx("p", {
            className: "ax-wrapped-number",
            style: typeof slide.stat.value === "string" ? { fontSize: "clamp(2rem, 11vw, 3.2rem)", background: "linear-gradient(160deg,#ffffff,#8fb0ff)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" } : void 0,
            children: slide.stat.value
          }),
          slide.stat.extra ? ALIX.jsx("p", { className: "ax-wrapped-note", children: slide.stat.extra }) : null
        ] }) : slide?.kind === "highlight" ? ALIX.jsxs("div", { className: "ax-wrapped-card", children: [
          ALIX.jsx("p", { className: "ax-wrapped-kicker", children: "Most liked post" }),
          ALIX.jsx("div", { className: "ax-wrapped-highlight", children: [
            slide.highlight.thumbUrl ? ALIX.jsx("img", { src: slide.highlight.thumbUrl, alt: "" }) : null,
            ALIX.jsx("p", { className: "ax-wrapped-label", style: { maxWidth: 260 }, children: slide.highlight.caption || "A post people loved" }),
            ALIX.jsx("p", { className: "ax-wrapped-note", children: `${slide.highlight.likeCount} likes` })
          ] })
        ] }) : slide?.kind === "friends" ? ALIX.jsxs("div", { className: "ax-wrapped-card", children: [
          ALIX.jsx("p", { className: "ax-wrapped-kicker", children: "Your people" }),
          ALIX.jsx("div", { className: "ax-wrapped-friends", children: slide.friends.map(
            (friend) => ALIX.jsx("span", { className: "ax-wrapped-friend", children: [
              ALIX.jsx(Avatar, { src: friend.avatarUrl, name: friend.fullName, size: 48 }),
              ALIX.jsx("span", { children: `@${friend.username}` })
            ] }, friend.id)
          ) }),
          ALIX.jsx("p", { className: "ax-wrapped-note", children: "The people who showed up for you this year." })
        ] }) : ALIX.jsxs("div", { className: "ax-wrapped-card", children: [
          ALIX.jsx("p", { className: "ax-wrapped-kicker", children: "That was your year" }),
          ALIX.jsx("p", { className: "ax-wrapped-label", children: `See you in ${year + 1}.` }),
          ALIX.jsx("button", {
            type: "button",
            className: "ax-wrapped-cta ax-wrapped-cta--primary",
            style: { maxWidth: 260, padding: "0 22px" },
            disabled: sharing,
            onClick: share,
            children: sharing ? "Preparing\u2026" : "Share my Wrapped"
          })
        ] })
      }),
      ALIX.jsx("div", { className: "ax-wrapped-foot", children: [
        ALIX.jsx("button", {
          type: "button",
          className: "ax-wrapped-cta",
          onClick: () => navigate("/"),
          children: "Back to feed"
        }),
        ALIX.jsx("button", {
          type: "button",
          className: "ax-wrapped-cta ax-wrapped-cta--primary",
          disabled: sharing || !data?.hasData,
          onClick: share,
          children: "Share"
        })
      ] })
    ]
  });
}
function VisitorsPage() {
  const list = useApi("visitors", "/api/profile/me/visitors");
  const settingsQuery = useApi("visitor-settings", "/api/profile/me/visitor-settings");
  const [open, setOpen] = useState(false);
  const action = useAction();
  const settings = settingsQuery.data || { enabled: true, hidden: false };
  const visitors = list.data?.items || [];
  function update(patch) {
    action.run(
      () => ALIX.api("/api/profile/me/visitor-settings", { method: "PUT", body: { ...settings, ...patch } }),
      { toast: "Visitor settings updated" }
    );
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, {
        title: "Profile visitors",
        subtitle: "People who stopped by recently.",
        actions: ALIX.jsx(IconButton, { icon: IconSettings, label: "Visibility settings", onClick: () => setOpen(true) })
      }),
      !settings.enabled ? ALIX.jsx("div", { className: "ax-card ax-row", children: [
        ALIX.jsx("span", { className: "ax-grow ax-body", children: "Visitor tracking is turned off." }),
        ALIX.jsx(Button, { size: "sm", variant: "primary", onClick: () => update({ enabled: true }), children: "Turn on" })
      ] }) : null,
      list.isPending ? ALIX.jsx(SkeletonList, { rows: 4 }) : list.isError && !list.data ? ALIX.jsx(QueryFailure, { query: list }) : visitors.length === 0 ? ALIX.jsx(Empty, { icon: IconEye, title: "No visitors yet", description: "When someone opens your profile, they will show up here." }) : ALIX.jsx("div", {
        className: "ax-card",
        children: ALIX.jsx("div", {
          className: "ax-list",
          children: visitors.map(
            (visitor) => ALIX.jsx(ALIX.Link, {
              to: `/u/${visitor.username}`,
              className: "ax-item",
              style: { textDecoration: "none", color: "inherit" },
              children: [
                ALIX.jsx(Avatar, { src: visitor.avatarUrl, name: visitor.fullName, size: 42 }),
                ALIX.jsxs("div", { className: "ax-grow", children: [
                  ALIX.jsxs("div", { className: "ax-row", children: [
                    ALIX.jsx("strong", { className: "ax-body ax-truncate", children: visitor.fullName }),
                    visitor.isVerified ? ALIX.jsx(ALIX.Verified, { size: 12, color: visitor.badgeColor }) : null
                  ] }),
                  ALIX.jsxs("p", { className: "ax-hint", children: ["@", visitor.username, " \xB7 ", timeAgo(visitor.visitedAt), " ago"] })
                ] }),
                ALIX.jsx(IconChevron, { size: 15 })
              ]
            }, `${visitor.id}-${visitor.visitedAt}`)
          )
        })
      }),
      ErrorLine({ error: action.error }),
      open ? ALIX.jsx(Sheet, {
        title: "Visitor privacy",
        onClose: () => setOpen(false),
        children: [
          ALIX.jsxs("div", { className: "ax-row", children: [
            ALIX.jsxs("div", { className: "ax-grow", children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: "See who visits me" }),
              ALIX.jsx("p", { className: "ax-hint", children: "When off, visits are not recorded at all." })
            ] }),
            ALIX.jsx("button", {
              type: "button",
              role: "switch",
              "aria-checked": settings.enabled,
              className: "ax-switch",
              "aria-label": "See who visits me",
              onClick: () => update({ enabled: !settings.enabled })
            })
          ] }),
          ALIX.jsxs("div", { className: "ax-row", children: [
            ALIX.jsxs("div", { className: "ax-grow", children: [
              ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: "Hide my visits" }),
              ALIX.jsx("p", { className: "ax-hint", children: "Your profile will not appear in other people's visitor lists." })
            ] }),
            ALIX.jsx("button", {
              type: "button",
              role: "switch",
              "aria-checked": settings.hidden,
              className: "ax-switch",
              "aria-label": "Hide my visits",
              onClick: () => update({ hidden: !settings.hidden })
            })
          ] }),
          ALIX.jsx("p", { className: "ax-hint", children: "Repeated refreshes count as one visit for 30 minutes." })
        ]
      }) : null
    ]
  });
}
function CollaborationsPage() {
  const query = useApi("collab-invites", "/api/collaborations/invitations");
  const action = useAction();
  const invites = query.data?.items || [];
  async function respond(invite, accept) {
    await action.run(() => ALIX.post(`/api/collaborations/${invite.postId}/${accept ? "accept" : "decline"}`), {
      toast: accept ? "You are now a collaborator" : "Invitation declined"
    });
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, { title: "Collaborations", subtitle: "Posts people asked you to co-author." }),
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : invites.length === 0 ? ALIX.jsx(Empty, { icon: IconUserPlus, title: "No invitations", description: "When someone invites you to co-author a post, it appears here." }) : ALIX.jsx("div", {
        className: "ax-stack",
        children: invites.map(
          (invite) => ALIX.jsxs("div", { className: "ax-card ax-stack", children: [
            ALIX.jsxs("div", { className: "ax-row", children: [
              ALIX.jsx(Avatar, { src: invite.from.avatarUrl, name: invite.from.fullName, size: 38 }),
              ALIX.jsxs("div", { className: "ax-grow", children: [
                ALIX.jsx("strong", { className: "ax-body", children: invite.from.fullName }),
                ALIX.jsxs("p", { className: "ax-hint", children: ["@", invite.from.username, " \xB7 ", timeAgo(invite.createdAt), " ago"] })
              ] })
            ] }),
            ALIX.jsx("p", { className: "ax-body", style: { margin: 0 }, children: invite.caption || "A post without a caption" }),
            ALIX.jsxs("div", { className: "ax-row", children: [
              ALIX.jsx(Button, { size: "sm", variant: "ghost", onClick: () => respond(invite, false), pending: action.pending, children: "Decline" }),
              ALIX.jsx(Button, { size: "sm", variant: "primary", onClick: () => respond(invite, true), pending: action.pending, children: "Accept" })
            ] })
          ] }, invite.postId)
        )
      }),
      ErrorLine({ error: action.error })
    ]
  });
}
function CollaboratePage() {
  const params = ALIX.useParams();
  const postId = params.postId;
  const navigate = ALIX.useNavigate();
  const current = useApi("collab-post", `/api/collaborations/post/${postId}`, { enabled: !!postId });
  const [username, setUsername] = useState("");
  const action = useAction();
  const items = current.data?.items || [];
  async function invite() {
    if (!username.trim()) return;
    await action.run(() => ALIX.post(`/api/posts/${postId}/collaborators`, { username }), {
      toast: "Invitation sent",
      after: () => setUsername("")
    });
  }
  async function remove(user) {
    await action.run(() => ALIX.del(`/api/collaborations/${postId}/${user.id}`), { toast: "Collaborator removed" });
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, { title: "Invite collaborator", subtitle: "Co-authors appear on the post and on their profile.", back: () => navigate(-1) }),
      ALIX.jsxs("div", { className: "ax-card ax-stack", children: [
        ALIX.jsx(Field, {
          label: "Username",
          children: ALIX.jsx("input", {
            className: "ax-input",
            value: username,
            placeholder: "@username",
            autoCapitalize: "none",
            onChange: (event) => setUsername(event.target.value)
          })
        }),
        ALIX.jsx(Button, { variant: "primary", block: true, onClick: invite, pending: action.pending, disabled: !username.trim(), children: "Send invitation" }),
        ErrorLine({ error: action.error })
      ] }),
      current.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : current.isError && !current.data ? ALIX.jsx(QueryFailure, { query: current }) : items.length === 0 ? ALIX.jsx(Empty, { icon: IconUserPlus, title: "No collaborators yet", description: "Invite one person above. They will see the post on their profile once they accept." }) : ALIX.jsx("div", {
        className: "ax-card",
        children: ALIX.jsx("div", {
          className: "ax-list",
          children: items.map(
            (item) => ALIX.jsxs("div", { className: "ax-item", children: [
              ALIX.jsx(Avatar, { src: item.avatarUrl, name: item.fullName, size: 38 }),
              ALIX.jsxs("div", { className: "ax-grow", children: [
                ALIX.jsx("strong", { className: "ax-body", children: item.fullName }),
                ALIX.jsxs("p", { className: "ax-hint", children: ["@", item.username, item.status === "pending" ? " \xB7 invited" : " \xB7 collaborator"] })
              ] }),
              ALIX.jsx(Button, { size: "sm", variant: "ghost", onClick: () => remove(item), pending: action.pending, children: "Remove" })
            ] }, item.id)
          )
        })
      }),
      ALIX.jsx(ALIX.Link, { to: `/p/${postId}`, className: "ax-btn ax-btn--ghost ax-btn--block", children: "Open the post" })
    ]
  });
}
function ProfileTabs(props) {
  // The profile now uses the app's own icon tab row underneath; the extra
  // Posts / Reposts / Featured / Saved strip is retired.
  return null;
  const location2 = ALIX.useLocation();
  const base = `/u/${props.username}`;
  const tabs = [
    { to: base, label: "Posts", icon: IconImage, exact: true },
    { to: `${base}/reposts`, label: "Reposts", icon: IconRepost },
    { to: `${base}/featured`, label: "Featured", icon: IconSparkle }
  ];
  if (props.isMe) tabs.push({ to: "/saved", label: "Saved", icon: IconBookmark });
  return ALIX.jsx("div", {
    className: "ax-tabs",
    style: { marginTop: 18 },
    children: tabs.map((tab) => {
      const active = tab.exact ? location2.pathname === tab.to : location2.pathname.startsWith(tab.to);
      return ALIX.jsx(ALIX.Link, {
        to: tab.to,
        className: cx("ax-tab", active ? "is-on" : ""),
        children: [ALIX.jsx(tab.icon, { size: 14, key: "i" }), ALIX.jsx("span", { children: tab.label, key: "t" })]
      }, tab.to);
    })
  });
}
function ProfileExtras(props) {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const query = useApi("profile", `/api/profile/${props.username}`);
  const data = query.data;
  const customization = data?.customization;
  const canonicalLink = (value) => {
    try { const url = new URL(value); return url.hostname.toLowerCase().replace(/^www\./, "") + url.pathname.replace(/\/+$/, "") + url.search + url.hash; }
    catch { return ""; }
  };
  const website = canonicalLink(props.website);
  const links = (customization?.links || []).filter((link) => !website || canonicalLink(link.url) !== website);
  const badges = customization?.badges || [];
  const accent = customization?.accent;
  return ALIX.jsxs(ALIX.Fragment, {
    children: [
      accent ? ALIX.jsx("div", { className: "ax-accent-strip", style: { marginTop: 14, "--ax-accent": accent } }) : null,
      badges.length > 0 || customization?.favouriteSong ? ALIX.jsxs("div", { className: "ax-wrap-row", style: { marginTop: 10 }, children: [
        ...badges.map(
          (badge) => ALIX.jsx("span", { className: "ax-chip", style: accent ? { background: "color-mix(in oklab, " + accent + " 16%, transparent)", borderColor: "color-mix(in oklab, " + accent + " 34%, transparent)", color: accent } : void 0, children: badge }, `b-${badge}`)
        ),
        customization?.favouriteSong ? ALIX.jsxs("span", { className: "ax-chip ax-chip--plain", children: [ALIX.jsx(IconMusic, { size: 12, key: "m" }), customization.favouriteSong] }) : null
      ] }) : null,
      links.length > 0 ? ALIX.jsx("div", { className: "ax-wrap-row", style: { marginTop: 8 }, children: links.map(
        (link) => ALIX.jsx("a", {
          href: link.url,
          target: "_blank",
          rel: "noopener noreferrer nofollow",
          className: "ax-linkrow",
          children: [ALIX.jsx(IconLink, { size: 13, key: "i" }), link.label]
        }, link.url)
      ) }) : null,
      customizeOpen ? ALIX.jsx(CustomizeSheet, { username: props.username, onClose: () => setCustomizeOpen(false) }) : null
    ]
  });
}
const ACCENTS = ["", "#2563EB", "#16C784", "#48E0B0", "#8B5CF6", "#F59E0B", "#EC4899"];
function CustomizeSheet(props) {
  const query = useApi("profile", `/api/profile/${props.username}`);
  const current = query.data?.customization;
  const [accent, setAccent] = useState(current?.accent || "");
  const [theme, setTheme] = useState(current?.theme || "default");
  const [layout, setLayout] = useState(current?.layout || "grid");
  const [song, setSong] = useState(current?.favouriteSong || "");
  const [links, setLinks] = useState(current?.links?.length ? current.links : [{ label: "", url: "" }]);
  const [badges, setBadges] = useState((current?.badges || []).join(", "));
  const action = useAction();
  useEffect(() => {
    if (!current) return;
    setAccent(current.accent || "");
    setTheme(current.theme || "default");
    setLayout(current.layout || "grid");
    setSong(current.favouriteSong || "");
    setLinks(current.links?.length ? current.links : [{ label: "", url: "" }]);
    setBadges((current.badges || []).join(", "));
  }, [current?.accent, current?.theme, current?.layout, current?.favouriteSong]);
  const badgeList = badges.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 3);
  async function save() {
    const result = await action.run(
      () => ALIX.api("/api/profile/me/customization", {
        method: "PUT",
        body: {
          accent,
          theme,
          layout,
          favouriteSong: song,
          links: links.filter((link) => link.url.trim()),
          badges: badgeList
        }
      }),
      { toast: "Profile updated" }
    );
    if (result) props.onClose();
  }
  return ALIX.jsx(Sheet, {
    title: "Customize profile",
    onClose: props.onClose,
    children: [
      ALIX.jsx("div", {
        className: "ax-preview-card",
        style: accent ? { borderColor: `color-mix(in oklab, ${accent} 40%, var(--border))` } : void 0,
        children: [
          accent ? ALIX.jsx("div", { className: "ax-accent-strip", style: { "--ax-accent": accent, marginBottom: 10 } }) : null,
          ALIX.jsxs("div", { className: "ax-row", children: [
            ALIX.jsx(Avatar, { name: caps(props.username), size: 38 }),
            ALIX.jsxs("span", { children: [
              ALIX.jsx("span", { className: "ax-body", style: { display: "block", fontWeight: 700 }, children: caps(props.username) }),
              ALIX.jsx("span", { className: "ax-hint", children: badgeList.length ? badgeList.join(" \xB7 ") : "Preview" })
            ] })
          ] }),
          song ? ALIX.jsxs("p", { className: "ax-hint ax-row", style: { marginTop: 8 }, children: [ALIX.jsx(IconMusic, { size: 12 }), song] }) : null
        ]
      }),
      ALIX.jsx(Field, {
        label: "Accent colour",
        children: ALIX.jsx("div", { className: "ax-swatches", children: ACCENTS.map(
          (colour) => ALIX.jsx("button", {
            type: "button",
            className: cx("ax-swatch", accent === colour && "is-on"),
            "aria-label": colour || "No accent",
            style: { background: colour || "var(--surface-3)" },
            onClick: () => {
              setAccent(colour);
              ALIX.toast(colour ? "Accent selected" : "Accent cleared");
            }
          }, colour || "none")
        ) })
      }),
      ALIX.jsx(Field, {
        label: "Profile theme",
        children: ALIX.jsx("select", {
          className: "ax-select",
          value: theme,
          onChange: (event) => setTheme(event.target.value),
          children: ["default", "navy", "mint", "sunset", "mono"].map(
            (value) => ALIX.jsx("option", { value, children: value.charAt(0).toUpperCase() + value.slice(1) }, value)
          )
        })
      }),
      ALIX.jsx(Field, {
        label: "Grid layout",
        children: ALIX.jsx("select", {
          className: "ax-select",
          value: layout,
          onChange: (event) => setLayout(event.target.value),
          children: [
            ALIX.jsx("option", { value: "grid", children: "Classic grid" }),
            ALIX.jsx("option", { value: "compact", children: "Compact" })
          ]
        })
      }),
      ALIX.jsx(Field, {
        label: "Favourite song",
        children: ALIX.jsx("input", { className: "ax-input", value: song, maxLength: 120, placeholder: "Track \u2014 artist", onChange: (event) => setSong(event.target.value) })
      }),
      ALIX.jsx(Field, {
        label: "Links",
        hint: "Up to three. https:// links only.",
        children: ALIX.jsx("div", { className: "ax-stack", children: links.map(
          (link, index) => ALIX.jsxs("div", { className: "ax-row", children: [
            ALIX.jsx("input", {
              className: "ax-input",
              style: { width: 96 },
              value: link.label,
              maxLength: 40,
              placeholder: "Label",
              onChange: (event) => setLinks(links.map((item, i) => i === index ? { ...item, label: event.target.value } : item))
            }),
            ALIX.jsx("input", {
              className: "ax-input",
              value: link.url,
              placeholder: "https://",
              onChange: (event) => setLinks(links.map((item, i) => i === index ? { ...item, url: event.target.value } : item))
            })
          ] }, `link-${index}`)
        ) })
      }),
      links.length < 3 ? ALIX.jsx(Button, { size: "sm", variant: "ghost", onClick: () => setLinks([...links, { label: "", url: "" }]), children: "Add another link" }) : null,
      ALIX.jsx(Field, {
        label: "Badges",
        hint: "Up to three, comma separated \u2014 e.g. Creator, Supporters.",
        children: ALIX.jsx("input", { className: "ax-input", value: badges, onChange: (event) => setBadges(event.target.value) })
      }),
      ALIX.jsx(Button, { variant: "primary", block: true, onClick: save, pending: action.pending, children: "Save changes" }),
      ALIX.jsx(Button, {
        variant: "ghost",
        block: true,
        pending: action.pending,
        onClick: async () => {
          if (!window.confirm("Reset your profile customisation?")) return;
          const result = await action.run(() => ALIX.del("/api/profile/me/customization"), { toast: "Customisation reset" });
          if (result) props.onClose();
        },
        children: "Reset to default"
      }),
      ErrorLine({ error: action.error })
    ]
  });
}
function caps(value) {
  return String(value || "").replace(/[._-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}
function RecordVisit(props) {
  const me = useApi("me", "/api/users/me");
  const done = useRef("");
  useEffect(() => {
    if (!props.username) return;
    if (me.data?.profile?.username === props.username) return;
    if (done.current === props.username) return;
    done.current = props.username;
    ALIX.post(`/api/profile/${props.username}/visit`).catch(() => {
    });
  }, [props.username, me.data?.profile?.username]);
  return null;
}
function ProfileReposts() {
  const params = ALIX.useParams();
  const query = useApi("profile-reposts", `/api/users/${params.username}/reposts`);
  const items = query.data?.items || [];
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, { title: "Reposts", subtitle: `@${params.username}`, back: () => history.back() }),
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : items.length === 0 ? ALIX.jsx(Empty, { icon: IconRepost, title: "No reposts yet", description: "Reposted posts show up here, credited to the original author." }) : ALIX.jsx("div", {
        className: "ax-grid",
        children: items.map(
          (post) => ALIX.jsx("span", { className: "ax-cell", children: [
            ALIX.jsx(ALIX.Link, { to: `/p/${post.id}`, children: ALIX.jsx(MediaThumb, { media: post.media?.[0] }) }),
            post.repostedBy ? ALIX.jsx("span", { className: "ax-cell-meta", children: `via @${post.repostedBy.username}` }) : null
          ] }, `${post.id}-${post.repostId || ""}`)
        )
      })
    ]
  });
}
function ProfileFeatured() {
  const params = ALIX.useParams();
  const query = useApi("profile", `/api/profile/${params.username}`);
  const options = useApi("featured-options", "/api/profile/me/featured-options", { enabled: Boolean(query.data?.isSelf) });
  const [picker, setPicker] = useState(false);
  const action = useAction();
  const featured = query.data?.featured || [];
  const isSelf = query.data?.isSelf;
  async function toggle(option) {
    if (option.featured) {
      await action.run(() => ALIX.del(`/api/profile/me/featured/${option.postId}`), { toast: "Removed from featured" });
    } else {
      await action.run(() => ALIX.post(`/api/profile/me/featured/${option.postId}`), { toast: "Added to featured" });
    }
  }
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, {
        title: "Featured",
        subtitle: `@${params.username}`,
        back: () => history.back(),
        actions: isSelf ? ALIX.jsx(Button, { size: "sm", variant: "primary", onClick: () => setPicker(true), children: "Choose" }) : null
      }),
      query.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : featured.length === 0 ? ALIX.jsx(Empty, {
        icon: IconSparkle,
        title: "No featured posts",
        description: isSelf ? "Pick up to six posts to pin at the top of your profile." : "Nothing pinned here yet.",
        action: isSelf ? ALIX.jsx(Button, { variant: "primary", onClick: () => setPicker(true), children: "Choose posts" }) : null
      }) : ALIX.jsx("div", {
        className: "ax-grid",
        children: featured.map(
          (post) => ALIX.jsx("span", { className: "ax-cell", children: ALIX.jsx(ALIX.Link, { to: `/p/${post.id}`, children: ALIX.jsx(MediaThumb, { media: post.media?.[0] }) }) }, post.id)
        )
      }),
      picker ? ALIX.jsx(Sheet, {
        title: "Feature up to 6 posts",
        onClose: () => setPicker(false),
        children: [
          options.isPending ? ALIX.jsx(SkeletonList, { rows: 2 }) : options.isError && !options.data ? ALIX.jsx(QueryFailure, { query: options }) : (options.data?.items || []).length === 0 ? ALIX.jsx(Empty, { icon: IconImage, title: "No posts to feature", description: "Publish a post first." }) : ALIX.jsx("div", {
            className: "ax-grid",
            children: (options.data?.items || []).map(
              (option) => ALIX.jsx("button", {
                type: "button",
                className: "ax-cell",
                style: { border: "none", padding: 0, cursor: "pointer" },
                onClick: () => toggle(option),
                children: [
                  option.thumbUrl ? ALIX.jsx("img", { src: option.thumbUrl, alt: "" }) : ALIX.jsx("span", { style: { display: "grid", placeItems: "center", height: "100%", background: "var(--surface-2)" }, children: ALIX.jsx(IconImage, { size: 18 }) }),
                  option.featured ? ALIX.jsx("span", { className: "ax-cell-badge", style: { background: "var(--accent)", color: "var(--accent-contrast)" }, children: ALIX.jsx(IconCheck, { size: 12 }) }) : null
                ]
              }, option.postId)
            )
          }),
          ErrorLine({ error: action.error })
        ]
      }) : null
    ]
  });
}
function uploadWithProgress(file, purpose, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    form.append("purpose", purpose);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/media/upload");
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(Math.round(event.loaded / event.total * 100));
    };
    xhr.onload = () => {
      let body = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.media) resolve(body.media);
      else reject(new Error(body?.error?.message || "Upload failed"));
    };
    xhr.onerror = () => reject(new Error("Upload failed"));
    xhr.send(form);
  });
}
function ChatAttach(props) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [progress, setProgress] = useState(0);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const client = ALIX.useQueryClient();
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);
  function reset() {
    setFile(null);
    setPreview("");
    setProgress(0);
    setCaption("");
    setError("");
    setSending(false);
  }
  function pick(selected) {
    if (!selected) return;
    setError("");
    if (selected.size > 100 * 1024 * 1024) {
      setError("Videos must be 100 MB or smaller");
      return;
    }
    if (!/^(video\/(mp4|webm)|image\/(jpeg|png|webp|gif))$/.test(selected.type)) {
      setError("Use MP4 or WebM video, or a JPG/PNG/WebP image");
      return;
    }
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }
  async function send() {
    if (!file) return;
    setSending(true);
    setError("");
    try {
      const media = await uploadWithProgress(file, "message", setProgress);
      await ALIX.post(`/api/conversations/${props.conversationId}/messages`, {
        body: caption.trim(),
        mediaId: media.id,
        clientId: `media-${media.id}`
      });
      await client.invalidateQueries({ queryKey: ["messages", props.conversationId] });
      await client.invalidateQueries({ queryKey: ["conversations"] });
      reset();
      if (props.onSent) props.onSent();
      ALIX.toast("Sent");
    } catch (err) {
      setError(err?.message || "Could not send that");
      setSending(false);
    }
  }
  return ALIX.jsxs(ALIX.Fragment, {
    children: [
      ALIX.jsx("input", {
        ref: inputRef,
        type: "file",
        accept: "video/mp4,video/webm,image/jpeg,image/png,image/webp,image/gif",
        hidden: true,
        onChange: (event) => pick(event.target.files?.[0])
      }),
      ALIX.jsx("button", {
        type: "button",
        className: "ax-iconbtn",
        style: { width: 30, height: 30 },
        "aria-label": "Attach a photo or video",
        onClick: () => inputRef.current?.click(),
        children: ALIX.jsx(IconVideo, { size: 18 })
      }),
      file ? ALIX.jsx(Sheet, {
        title: "Preview",
        onClose: () => reset(),
        children: [
          file.type.startsWith("video/") ? ALIX.jsx("video", { src: preview, controls: true, playsInline: true, className: "ax-chat-video", style: { maxWidth: "100%" } }) : ALIX.jsx("img", { src: preview, alt: "", style: { width: "100%", borderRadius: 12 } }),
          ALIX.jsxs("p", { className: "ax-hint", children: [file.name, " \xB7 ", (file.size / 1048576).toFixed(1), " MB"] }),
          ALIX.jsx("input", {
            className: "ax-input",
            value: caption,
            maxLength: 4e3,
            placeholder: "Add a caption (optional)",
            onChange: (event) => setCaption(event.target.value)
          }),
          sending ? ALIX.jsxs("div", { className: "ax-upload-bar", style: { marginTop: 4 }, children: [ALIX.jsx("span", { style: { width: `${progress}%` } })] }) : null,
          ErrorLine({ error }),
          ALIX.jsx(Button, { variant: "primary", block: true, onClick: send, pending: sending, children: sending ? `Uploading ${progress}%` : "Send" })
        ]
      }) : null
    ]
  });
}
function alixOpenMedia(media, caption, sourceEl) {
  if (!media || !media.url) return;
  window.dispatchEvent(new CustomEvent("alix-media-open", {
    detail: {
      id: media.id || "",
      mediaId: media.id || "",
      url: media.url,
      kind: media.kind || "image",
      mime: media.mime || "",
      size: media.size || 0,
      width: media.width || null,
      height: media.height || null,
      durationMs: media.durationMs || 0,
      thumbUrl: media.thumbUrl || media.poster || "",
      poster: media.thumbUrl || "",
      previewUrl: media.previewUrl || "",
      caption: caption || "",
      sourceEl: sourceEl || null
    }
  }));
}
function ChatAttachment(props) {
  const attachment = props.attachment;
  if (!attachment) return null;
  const caption = props.caption || "";
  if (attachment.kind === "video") {
    return ALIX.jsx("div", {
      className: "ax-chat-att",
      children: ALIX.jsxs("div", {
        className: "ax-chat-video-wrap",
        children: [
          ALIX.jsx("video", {
            src: attachment.url,
            poster: attachment.thumbUrl || void 0,
            controls: true,
            playsInline: true,
            preload: "metadata",
            className: "ax-chat-video"
          }),
          ALIX.jsx("button", {
            type: "button",
            className: "ax-chat-expand",
            onClick: (event) => alixOpenMedia(attachment, caption, event.currentTarget.closest(".ax-chat-att") || event.currentTarget),
            children: "View"
          })
        ]
      })
    });
  }
  return ALIX.jsx("div", {
    className: "ax-chat-att",
    children: ALIX.jsx("button", {
      type: "button",
      className: "ax-chat-media-open",
      "aria-label": "View photo",
      onClick: (event) => alixOpenMedia(attachment, caption, event.currentTarget.querySelector("img") || event.currentTarget),
      children: ALIX.jsx("img", { src: attachment.url, alt: "", loading: "lazy" })
    })
  });
}
function useAppearance(conversationId) {
  const query = useApi("appearance", `/api/conversations/${conversationId}/appearance`, { enabled: Boolean(conversationId) });
  return query.data?.appearance || { theme: "default", accent: "", background: "plain" };
}
function ChatTheme(props) {
  const appearance = useAppearance(props.conversationId);
  useEffect(() => {
    const element = document.getElementById(`alix-chat-${props.conversationId}`);
    if (!element) return;
    element.dataset.axTheme = appearance.theme === "default" ? "" : appearance.theme;
    element.dataset.axBg = appearance.background === "plain" ? "" : appearance.background;
    if (appearance.accent) element.style.setProperty("--accent", appearance.accent);
    else element.style.removeProperty("--accent");
    return () => {
      element.style.removeProperty("--accent");
    };
  }, [appearance.theme, appearance.background, appearance.accent, props.conversationId]);
  return null;
}
function ChatAppearance(props) {
  const [open, setOpen] = useState(false);
  const appearance = useAppearance(props.conversationId);
  const action = useAction();
  const [theme, setTheme] = useState(appearance.theme);
  const [background, setBackground] = useState(appearance.background);
  const [accent, setAccent] = useState(appearance.accent);
  useEffect(() => {
    setTheme(appearance.theme);
    setBackground(appearance.background);
    setAccent(appearance.accent);
  }, [appearance.theme, appearance.background, appearance.accent]);
  const themes = [
    { id: "default", label: "Default", colour: "var(--surface-2)" },
    { id: "midnight", label: "Midnight", colour: "linear-gradient(160deg,#101b35,#17325c)" },
    { id: "mint", label: "Mint", colour: "linear-gradient(160deg,#16c784,#48e0b0)" },
    { id: "sunset", label: "Sunset", colour: "linear-gradient(160deg,#f59e0b,#ec4899)" },
    { id: "mono", label: "Mono", colour: "linear-gradient(160deg,#64748b,#334155)" }
  ];
  async function apply(next) {
    await action.run(
      () => ALIX.api(`/api/conversations/${props.conversationId}/appearance`, {
        method: "PUT",
        body: { theme: next.theme ?? theme, background: next.background ?? background, accent: next.accent ?? accent }
      }),
      { toast: "Chat theme updated" }
    );
  }
  return ALIX.jsxs(ALIX.Fragment, {
    children: [
      ALIX.jsx("button", {
        type: "button",
        className: "ax-iconbtn",
        "aria-label": "Chat appearance",
        onClick: () => setOpen(true),
        children: ALIX.jsx(IconPalette, { size: 19 })
      }),
      open ? ALIX.jsx(Sheet, {
        title: "Chat appearance",
        onClose: () => setOpen(false),
        children: [
          ALIX.jsx("p", { className: "ax-label", children: "Theme" }),
          ALIX.jsx("div", {
            className: "ax-grid ax-grid--2",
            children: themes.map(
              (item) => ALIX.jsx("button", {
                type: "button",
                className: cx("ax-theme-swatch", theme === item.id && "is-on"),
                style: { background: item.colour },
                onClick: () => {
                  setTheme(item.id);
                  apply({ theme: item.id });
                },
                children: item.label
              }, item.id)
            )
          }),
          ALIX.jsx("p", { className: "ax-label", children: "Background" }),
          ALIX.jsx("div", { className: "ax-row", children: [
            ALIX.jsx(Button, { size: "sm", variant: background === "plain" ? "primary" : "ghost", onClick: () => {
              setBackground("plain");
              apply({ background: "plain" });
            }, children: "Plain" }),
            ALIX.jsx(Button, { size: "sm", variant: background === "dots" ? "primary" : "ghost", onClick: () => {
              setBackground("dots");
              apply({ background: "dots" });
            }, children: "Dots" })
          ] }),
          ALIX.jsx("p", { className: "ax-label", children: "Accent" }),
          ALIX.jsx("div", { className: "ax-swatches", children: ACCENTS.map(
            (colour) => ALIX.jsx("button", {
              type: "button",
              className: cx("ax-swatch", accent === colour && "is-on"),
              "aria-label": colour || "Default accent",
              style: { background: colour || "var(--surface-3)" },
              onClick: () => {
                setAccent(colour);
                apply({ accent: colour });
              }
            }, `chat-${colour || "none"}`)
          ) }),
          ALIX.jsx(Button, {
            variant: "ghost",
            block: true,
            pending: action.pending,
            onClick: async () => {
              await action.run(() => ALIX.del(`/api/conversations/${props.conversationId}/appearance`), { toast: "Theme reset" });
              setTheme("default");
              setBackground("plain");
              setAccent("");
            },
            children: "Reset theme"
          }),
          ALIX.jsx("p", { className: "ax-hint", children: "Themes are yours only \u2014 they never change what the other person sees." }),
          ErrorLine({ error: action.error })
        ]
      }) : null
    ]
  });
}
function ChatGallery(props) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(null);
  const query = useApi("chat-media", `/api/conversations/${props.conversationId}/media`, { enabled: open });
  const items = query.data?.items || [];
  const images = items.filter((item) => item.kind === "image");
  const videos = items.filter((item) => item.kind === "video");
  return ALIX.jsxs(ALIX.Fragment, {
    children: [
      ALIX.jsx("button", {
        type: "button",
        className: "ax-iconbtn",
        "aria-label": "Shared media",
        onClick: () => setOpen(true),
        children: ALIX.jsx(IconImage, { size: 19 })
      }),
      open ? ALIX.jsx(Sheet, {
        title: "Shared media",
        onClose: () => setOpen(false),
        children: [
          query.isPending ? ALIX.jsx(SkeletonList, { rows: 1 }) : query.isError && !query.data ? ALIX.jsx(QueryFailure, { query: query }) : items.length === 0 ? ALIX.jsx(Empty, { icon: IconImage, title: "Nothing shared yet", description: "Photos and videos sent in this chat appear here." }) : ALIX.jsxs(ALIX.Fragment, {
            children: [
              videos.length > 0 ? ALIX.jsx("p", { className: "ax-label", children: "Videos" }) : null,
              videos.length > 0 ? ALIX.jsx("div", { className: "ax-grid", children: videos.map(
                (video) => ALIX.jsx("button", {
                  type: "button",
                  className: "ax-cell",
                  style: { border: "none", padding: 0, cursor: "pointer", position: "relative", overflow: "hidden" },
                  onClick: () => alixOpenMedia(video),
                  children: ALIX.jsxs(ALIX.Fragment, { children: [
                    ALIX.jsx("img", { src: video.thumbUrl || video.url, alt: "", loading: "lazy" }),
                    ALIX.jsx("span", { className: "ax-cell-badge", children: ALIX.jsx(IconVideo, { size: 11 }) })
                  ] })
                }, video.messageId)
              ) }) : null,
              images.length > 0 ? ALIX.jsx("p", { className: "ax-label", children: "Photos" }) : null,
              images.length > 0 ? ALIX.jsx("div", { className: "ax-grid", children: images.map(
                (image) => ALIX.jsx("button", { type: "button", className: "ax-cell", style: { border: "none", padding: 0, cursor: "zoom-in", overflow: "hidden" }, onClick: () => alixOpenMedia(image), children: ALIX.jsx("img", { src: image.url, alt: "", loading: "lazy" }) }, image.messageId)
              ) }) : null
            ]
          }),
          playing ? ALIX.jsx("video", { src: playing.url, controls: true, autoPlay: true, playsInline: true, className: "ax-chat-video", style: { maxWidth: "100%" } }) : null
        ]
      }) : null
    ]
  });
}
function MorePage() {
  const tiles = [
    { to: "/contacts", label: "Contacts", icon: IconUserPlus, note: "Find friends & invite" },
    { to: "/circles", label: "Circles", icon: IconUsers, note: "Private groups" },
    { to: "/saved", label: "Collections", icon: IconBookmark, note: "Organise saves" },
    { to: "/questions", label: "Questions", icon: IconQuestion, note: "Ask your followers" },
    { to: "/memories", label: "Memories", icon: IconClock, note: "On this day" },
    { to: "/wrapped", label: "Wrapped", icon: IconSparkle, note: "Your year" },
    { to: "/visitors", label: "Visitors", icon: IconEye, note: "Profile visits" },
    { to: "/collaborations", label: "Collaborations", icon: IconUserPlus, note: "Co-authored posts" }
  ];
  return ALIX.jsxs("div", {
    className: "ax-page",
    children: [
      ALIX.jsx(TopBar, { title: "More on ALIX", subtitle: "Everything you can do, in one place." }),
      ALIX.jsxs("div", {
        className: "ax-grid ax-grid--2",
        children: tiles.map(
          (tile) => ALIX.jsx(ALIX.Link, {
            to: tile.to,
            className: "ax-card",
            style: { textDecoration: "none", color: "inherit", display: "flex", gap: 10, alignItems: "center" },
            children: [
              ALIX.jsx("span", { style: { display: "grid", placeItems: "center", width: 38, height: 38, borderRadius: 11, background: "var(--accent-soft)", color: "var(--accent-strong)" }, children: ALIX.jsx(tile.icon, { size: 19 }) }),
              ALIX.jsxs("span", { style: { minWidth: 0 }, children: [
                ALIX.jsx("span", { style: { display: "block", fontSize: "0.875rem", fontWeight: 600 }, children: tile.label }),
                ALIX.jsx("span", { className: "ax-hint", children: tile.note })
              ] })
            ]
          }, tile.to)
        )
      })
    ]
  });
}
window.__ALIX_FEATURES__ = {
  pages: {
    circles: CirclesPage,
    circle: CircleDetail,
    notes: NotesPage,
    saved: SavedPage,
    questions: QuestionsPage,
    profileQuestions: ProfileQuestions,
    memories: MemoriesPage,
    wrappedYears: WrappedYears,
    wrapped: WrappedReel,
    wrappedCard: WrappedCardPage,
    visitors: VisitorsPage,
    collaborations: CollaborationsPage,
    collaborate: CollaboratePage,
    reposts: ProfileReposts,
    featured: ProfileFeatured,
    more: MorePage
  },
  slots: {
    NotesStrip,
    ProfileTabs,
    ProfileExtras,
    RecordVisit,
    ChatTheme,
    ChatAttach,
    ChatAttachment,
    ChatAppearance,
    ChatGallery
  }
};
