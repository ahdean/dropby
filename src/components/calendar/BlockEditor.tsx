"use client";

import { useEffect, useId, useMemo, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { draftFiles, dropDraftFiles, keepDraftFiles } from "@/lib/draft-files";
import { note, recall } from "@/lib/remember";
import { LocationField } from "@/components/places/LocationField";
import { MaraNudge } from "@/components/mara/MaraNudge";
import { Button, IconButton } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { useFeedback } from "@/components/ui/Feedback";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { Toggle } from "@/components/ui/Switch";
import { locationLabel, splitLocation } from "@/lib/maps";
import { describeConflict, expandBlocks, findConflict } from "@/lib/calendar/model";
import { MIN_BLOCK_MINUTES, SNAP_MINUTES } from "@/lib/constants";
import { DOOR_ICON, defaultTitleFor, isAutomaticTitle } from "@/lib/event-icon";
import { eventPictureSrc, isStoredPicture, presetById, presetFile, presetFor, presetPath, presetSrc } from "@/lib/event-picture";
import { VISIBILITY, readStyle, readVisibility, type EventStyle, type Visibility } from "@/lib/event-style";
import { EventCard, EventPageShell } from "@/components/event/EventPageShell";
import { EventTitle } from "@/components/event/EventTitle";
import { GalleryEditor, galleryFromPaths, type GalleryItem } from "@/components/event/Gallery";
import { StylePanel } from "@/components/event/StylePanel";
import { PlacesDialog } from "@/components/places/PlacesManager";
import { PlaceFinder } from "@/components/places/PlaceFinder";
import { locationForPlace } from "@/lib/places-search";
import { ActivitiesDialog } from "@/components/activities/ActivitiesManager";
import { IdeasField } from "@/components/activities/BlockIdeas";
import { MovieFinder } from "@/components/activities/MovieFinder";
import { isMovieIdea, movieDetails, movieListFor } from "@/lib/movies";
import { IdeaPicker, OptionChip } from "@/components/activities/IdeaPicker";
import {
  IDEA_LIBRARY,
  inSeason,
  libraryIdeaNamed,
  optionFromLibrary,
  optionsFromActivities,
  partsOf,
  placeForEvent,
  placeQueryFor,
  placesFor,
  readIdeas,
  type BlockIdea,
  type IdeaOption,
} from "@/lib/activities";
import { useActivities } from "@/lib/data/activities";
import { draftFromBlock, isEventPagesNotSetUp, isIdeasNotSetUp, isPicturesNotSetUp, useBlockActions, useMyPlaces } from "@/lib/data/blocks";
import { removeEventPictureIfUnused, useEventPictureUpload } from "@/lib/data/event-pictures";
import { useSavedPlaces } from "@/lib/data/saved-places";
import { useSession } from "@/lib/data/session";
import { shiftSeries, type Occurrence } from "@/lib/recurrence";
import { addDays, formatDayKey, formatMinutes, formatSpan, minutesFromDay, todayKey, utcToZoned, zonedToUtc, type DayKey } from "@/lib/time";
import type { BlockDraft, BlockType, CalendarBlock, Group, Profile } from "@/lib/types";
import { EVERYONE } from "@/lib/audience";
import { AudiencePicker, type AudienceValue } from "./AudiencePicker";
import { CoverPicture, useFilePreview } from "./PictureField";
import { FreeIdeas } from "./FreeIdeas";
import { DayPicker } from "./DayPicker";
import { AnchoredBox } from "./Anchored";
import { ChatBox, ChatList, EVERYONE as CHAT_EVERYONE, useBlockChat, type ChatTarget } from "@/components/event/Chat";
import { AvatarStack } from "@/components/ui/Avatar";
import type { DayRange } from "./useBlockGestures";

export type EditorState =
  | {
      mode: "create";
      range: DayRange;
      preset?: {
        type?: BlockType;
        emoji?: string;
        title?: string;
        location?: string;
        description?: string;
        audience?: AudienceValue;
        ideas?: BlockIdea[];
      };
    }
  | {
      mode: "edit";
      block: CalendarBlock;
      occurrence: Occurrence;
      /** Start the chat's message box on a private message to this person. */
      chatTo?: string | null;
      /** Scroll down to the chat when opening (from a chat notification). */
      focusChat?: boolean;
      /**
       * The block on the calendar that was tapped: the details drop down from
       * it (title, place, details) instead of opening the whole editor.
       */
      anchor?: HTMLElement | null;
    };

/**
 * Ideas (activities to pick, options to vote on) in the editor. Hidden for
 * now; the code stays so they can come back by setting this to true.
 */
const SHOW_IDEAS = false;

/** The longest a block may be (the database allows up to 24 hours). */
const MAX_BLOCK_MINUTES = 24 * 60;

interface Form {
  type: BlockType;
  dayKey: DayKey;
  /** Minutes after midnight of `dayKey`, any time of day. */
  startMin: number;
  /** Minutes after midnight of `dayKey`: above 1440 when the block ends the next day. */
  endMin: number;
  repeat: boolean;
  title: string;
  emoji: string;
  location: string;
  description: string;
  /** The picture already stored for this event (null: none, or removed). */
  picturePath: string | null;
  /** A newly chosen picture, uploaded when the event is saved. */
  pictureFile: File | null;
  /** A preset picture (public/event-presets), stored with the event when it is saved. */
  presetId: string | null;
  /** The preset was picked for you (not by you), so a new title may swap it for one that suits it. */
  autoPicture: boolean;
  rsvp: boolean;
  audience: AudienceValue;
  /** Ideas of what to do (Free time only). */
  ideas: BlockIdea[];
  /** How the event's page looks. */
  style: EventStyle;
  /** The event's extra pictures. */
  gallery: GalleryItem[];
  /** Who can see the event. */
  visibility: Visibility;
}


/** What the automatic picture is chosen by, so it stays the same each time the block is opened. */
function pictureSeed(state: EditorState): string {
  return state.mode === "create" ? `${state.range.dayKey}:${state.range.startMin}` : state.block.id;
}

function initialForm(state: EditorState, zone: string): Form {
  if (state.mode === "create") {
    const type = state.preset?.type ?? "free";
    const title = state.preset?.title ?? "";
    return {
      type,
      dayKey: state.range.dayKey,
      startMin: state.range.startMin,
      endMin: state.range.endMin,
      repeat: false,
      title,
      emoji: state.preset?.emoji ?? DOOR_ICON,
      location: state.preset?.location ?? "",
      description: state.preset?.description ?? "",
      picturePath: null,
      pictureFile: null,
      // Every new event starts with a picture (one that suits its title, if any).
      presetId: type === "join" ? presetFor(title, pictureSeed(state)) : null,
      autoPicture: type === "join",
      rsvp: true,
      audience: state.preset?.audience ?? EVERYONE,
      ideas: state.preset?.ideas ?? [],
      style: {},
      gallery: [],
      visibility: "people",
    };
  }
  const { block, occurrence } = state;
  const start = utcToZoned(occurrence.startIso, zone);
  return {
    type: block.type,
    dayKey: start.dayKey,
    startMin: start.minutes,
    // Counted from the start day's midnight, so a block that runs past midnight keeps its real end.
    endMin: minutesFromDay(occurrence.endIso, start.dayKey, zone),
    repeat: block.repeat_weekly,
    title: block.title ?? "",
    emoji: block.emoji ?? DOOR_ICON,
    location: block.location ?? "",
    description: block.description ?? "",
    picturePath: block.picture_path ?? null,
    pictureFile: null,
    // An event without a picture is shown with one (saved only if the event is saved).
    presetId: block.type === "join" && !block.picture_path ? presetFor(block.title ?? "", pictureSeed(state)) : null,
    autoPicture: block.type === "join" && !block.picture_path,
    rsvp: block.rsvp_enabled,
    audience: { audience: block.audience, userIds: block.shared_user_ids, groupIds: block.shared_group_ids },
    ideas: readIdeas(block.ideas),
    style: readStyle(block.style),
    gallery: galleryFromPaths(block.gallery_paths),
    visibility: readVisibility(block.visibility),
  };
}

/**
 * The form as text, to tell whether anything was changed (a picture picked
 * for you doesn't count: closing the drop-down then saves nothing).
 */
function fingerprint(f: Form): string {
  return JSON.stringify({
    ...f,
    pictureFile: f.pictureFile ? `${f.pictureFile.name}:${f.pictureFile.size}:${f.pictureFile.lastModified}` : null,
    presetId: f.autoPicture ? null : f.presetId,
    autoPicture: null,
    gallery: f.gallery.map((item) => item.key),
  });
}

/** The same place, give or take capitals and spaces? */
function sameText(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

/** How an end time reads in the list: "1 AM (next day)" once it is past midnight. */
function endLabel(minutes: number): string {
  if (minutes === 1440) return "12 AM (midnight)";
  return minutes > 1440 ? `${formatMinutes(minutes - 1440)} (next day)` : formatMinutes(minutes);
}

/** Half-hour choices between two times, plus the current value if it is off the grid. */
function timeOptions(from: number, to: number, current: number): number[] {
  const options = new Set<number>([current]);
  for (let minutes = from; minutes <= to; minutes += SNAP_MINUTES) options.add(minutes);
  return [...options].filter((m) => m >= Math.min(from, current) && m <= Math.max(to, current)).sort((a, b) => a - b);
}

/** Where the event being made (or changed) is kept for a refresh: remember.ts, and its pictures in draft-files.ts. */
const DRAFT = "event-draft";
interface Draft {
  key: string;
  /** The form, but for pictures that aren't uploaded yet. */
  form: Omit<Form, "pictureFile">;
  /** There are some of those. */
  files: boolean;
}
/** Which block, or new block, an editor is for. */
const editorKey = (state: EditorState) => (state.mode === "create" ? `new:${pictureSeed(state)}` : `${state.block.id}:${state.occurrence.index}`);
const draftFor = (key: string): Draft | null => {
  const draft = recall(DRAFT) as Draft | undefined;
  return draft?.key === key && draft.form ? draft : null;
};
/** Whether a refresh should open this block again: its whole page was open, or something had been typed. */
export const hasDraft = (blockId: string, occurrence: number) => draftFor(`${blockId}:${occurrence}`) !== null;

interface EditorProps {
  state: EditorState | null;
  zone: string;
  /** Every block on the calendar; the viewer's own are used to detect overlaps. */
  blocks: CalendarBlock[];
  connections: Profile[];
  groups: Group[];
  minDay: DayKey;
  maxDay: DayKey;
  onClose: () => void;
  /** Ideas (and events) for this Free time: opens the ideas window for it. */
  onFindIdeas?: (block: CalendarBlock, occurrence: number) => void;
  /**
   * Called after a successful save. `invite` asks the parent to open "Invite
   * by text". `quiet`: saved from the drop-down, which has already closed.
   */
  onSaved: (result: { blockId: string; occurrence: number; invite: boolean; type: BlockType; quiet: boolean }) => void;
}

/**
 * The form for creating or editing a block. It is mounted fresh each time it
 * opens, so it always starts from the block (or the dragged range) it was
 * opened for.
 */
export function BlockEditor(props: EditorProps) {
  if (!props.state) return null;
  // A fresh form for each block (the drop-down is not modal: another block can be tapped while one is open).
  const key = editorKey(props.state);
  return <EditorDialog key={key} {...props} state={props.state} />;
}

/** Keeps what's typed (and the pictures chosen) while the editor is open, so a refresh doesn't lose it. */
function useDraft(key: string, form: Form, setForm: Dispatch<SetStateAction<Form>>, filesToCome: boolean, worth: boolean) {
  const { pictureFile, gallery } = form;
  /** Pictures kept from before the refresh, on their way back. */
  const coming = useRef(filesToCome);
  const kept = useRef(false);
  useEffect(() => {
    const files = coming.current || pictureFile !== null || gallery.some((g) => g.file);
    const plain = { ...form, pictureFile: undefined, gallery: gallery.filter((g) => !g.file) };
    note(DRAFT, worth ? ({ key, form: plain, files } satisfies Draft) : null);
  }, [form, gallery, key, pictureFile, worth]);
  useEffect(() => {
    const chosen = gallery.flatMap((g) => (g.file ? [{ key: g.key, file: g.file }] : []));
    if (pictureFile || chosen.length > 0) {
      kept.current = true;
      void keepDraftFiles({ key, cover: pictureFile, gallery: chosen });
    } else if (kept.current) {
      kept.current = false;
      void dropDraftFiles();
    }
  }, [gallery, key, pictureFile]);
  useEffect(() => {
    if (!coming.current) return;
    let live = true;
    void draftFiles(key).then((files) => {
      if (!live) return;
      coming.current = false;
      if (!files) return;
      setForm((f) => ({
        ...f,
        // (unless another has been picked in the meantime)
        ...(files.cover && !f.pictureFile && !f.presetId && !f.picturePath && { pictureFile: files.cover }),
        gallery: [...f.gallery, ...files.gallery.filter((g) => !f.gallery.some((x) => x.key === g.key)).map((g) => ({ ...g, preview: URL.createObjectURL(g.file) }))],
      }));
    });
    return () => {
      live = false;
    };
  }, [key, setForm]);
  // Saved, or closed: nothing to come back to.
  useEffect(
    () => () => {
      note(DRAFT, null);
      if (kept.current) void dropDraftFiles();
    },
    [],
  );
}

function EditorDialog({
  state,
  zone,
  blocks,
  connections,
  groups,
  minDay,
  maxDay,
  onClose,
  onFindIdeas,
  onSaved,
}: EditorProps & { state: EditorState }) {
  const { userId } = useSession();
  const actions = useBlockActions();
  const uploadPicture = useEventPictureUpload();
  const places = useMyPlaces();
  const { places: savedPlaces } = useSavedPlaces();
  const { activities } = useActivities();
  const [placesOpen, setPlacesOpen] = useState<"save" | "manage" | null>(null);
  const [activitiesOpen, setActivitiesOpen] = useState(false);
  const [planPickerOpen, setPlanPickerOpen] = useState(false);
  const [finderOpen, setFinderOpen] = useState(false);
  /** The movie finder (for a movie plan: see a movie, movie night, a watch party). */
  const [moviesOpen, setMoviesOpen] = useState(false);
  const { toast, toastError, choose, dismissUndo } = useFeedback();
  const ids = useId();
  // An "Undo" message from before (a block just added or deleted) would sit over the editor.
  useEffect(() => dismissUndo(), [dismissUndo]);

  const [start] = useState(() => {
    const first = initialForm(state, zone);
    // (after a refresh: as it was, with what had been typed)
    const draft = draftFor(editorKey(state));
    return { form: draft ? { ...first, ...draft.form, pictureFile: null } : first, print: fingerprint(first), files: draft?.files ?? false };
  });
  const [form, setForm] = useState<Form>(start.form);
  /** Tapped on the calendar: the short drop-down, until "More" opens the whole editor. */
  const anchor = state.mode === "edit" ? (state.anchor ?? null) : null;
  const [expanded, setExpanded] = useState(!anchor);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useDraft(editorKey(state), form, setForm, start.files, state.mode === "create" || expanded || fingerprint(form) !== start.print);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
  const seed = pictureSeed(state);
  /** A new title; a picture that was picked for you follows it ("Pizza night" → pizza). */
  const setTitle = (title: string) =>
    setForm((f) => ({ ...f, title, presetId: f.type === "join" && f.autoPicture ? presetFor(title, seed) : f.presetId }));
  const picture = { path: form.picturePath, file: form.pictureFile, preset: form.presetId };
  // The cover as an address (for the page's background, when that is the cover blurred).
  const filePreview = useFilePreview(form.pictureFile);
  const coverSrc = filePreview ?? (form.presetId ? presetSrc(form.presetId) : eventPictureSrc(form.picturePath));
  /** The "Customize" window (background, emoji, title style) is open. */
  const [styling, setStyling] = useState(false);
  /** The day picker (from When) is open. */
  const [pickingDay, setPickingDay] = useState(false);
  const dayPicker = pickingDay && (
    <DayPicker
      value={form.dayKey}
      today={todayKey(zone)}
      min={minDay}
      max={maxDay}
      onPick={(day) => set("dayKey", day)}
      onClose={() => setPickingDay(false)}
    />
  );
  const pictureHandlers = {
    onPreset: (id: string) => setForm((f) => ({ ...f, presetId: id, autoPicture: false, pictureFile: null })),
    onFile: (file: File) => setForm((f) => ({ ...f, pictureFile: file, presetId: null, autoPicture: false })),
    onRemove: () => setForm((f) => ({ ...f, pictureFile: null, picturePath: null, presetId: null, autoPicture: false })),
  };

  /** Is this saved place the one in "Where" (same words, or the same pin)? */
  const isChosen = (place: { address: string }) => {
    const chosen = splitLocation(form.location);
    const saved = splitLocation(place.address);
    return sameText(form.location, place.address) || (saved.link !== null && saved.link === chosen.link);
  };

  const editing = state.mode === "edit" ? state : null;
  /** The block as it is now (its ideas change straight away, from here or the ideas window). */
  const liveBlock = editing ? (blocks.find((b) => b.id === editing.block.id) ?? editing.block) : null;
  const isJoin = form.type === "join";

  /** A title that was filled in for you (empty, the usual one, or an activity's name), so a new pick may replace it. */
  const filledIn = (title: string) =>
    isAutomaticTitle(title) || Boolean(libraryIdeaNamed(title)) || activities.some((a) => sameText(a.name, title));
  /**
   * An activity picked as the plan: the event gets its icon, and its name as
   * the title (unless you typed your own), and for a pair its place. Tapping
   * the chosen one again takes it off: back to the open door.
   */
  const [picked, setPicked] = useState<IdeaOption | "none" | null>(null);
  const choosePlan = (option: IdeaOption, toggle = true) => {
    if (toggle && option.key === planKey) {
      setPicked("none");
      setForm((f) => ({
        ...f,
        emoji: DOOR_ICON,
        title: sameText(f.title, option.title) ? defaultTitleFor(DOOR_ICON) : f.title,
        location: option.place && sameText(f.location, placeForEvent(option.place)) ? "" : f.location,
      }));
      return;
    }
    setPicked(option);
    setForm((f) => ({
      ...f,
      emoji: option.emoji || DOOR_ICON,
      title: filledIn(f.title) ? option.title : f.title,
      location: option.place ? placeForEvent(option.place) : f.location,
    }));
  };
  const isPlan = (option: IdeaOption) =>
    sameText(form.title, option.title) && (!option.place || isChosen({ address: option.place.address }));
  // Your activities and pairs; until you have some, ideas that suit the time of day.
  const yourOptions = optionsFromActivities(activities, savedPlaces);
  const timeParts = partsOf(form.startMin, form.endMin);
  const suggestedOptions =
    yourOptions.length > 0
      ? yourOptions
      : IDEA_LIBRARY.filter((item) => inSeason(item, form.dayKey) && item.times.some((t) => timeParts.includes(t)))
          .slice(0, 6)
          .map(optionFromLibrary);
  // The one chosen: the one just picked; otherwise the one named in the title
  // (a pair, listed before its activity, when its place is the one in "Where").
  const planKey = picked === "none" ? undefined : picked ? picked.key : suggestedOptions.find(isPlan)?.key;
  /** The activity chosen as the plan, by name (for finding places for it). */
  const planName = planKey
    ? ((picked && picked !== "none" && picked.key === planKey ? picked.title : suggestedOptions.find((o) => o.key === planKey)?.title) ?? form.title)
    : null;
  // One picked from the full list shows in the row too.
  const planOptions =
    picked && picked !== "none" && !suggestedOptions.some((o) => o.key === picked.key) ? [picked, ...suggestedOptions] : suggestedOptions;
  // With an idea from the list as the plan, saved places of the sort it usually happens in come first (Brunch: restaurants, cafés).
  const planKinds = libraryIdeaNamed(form.title)?.kinds ?? [];
  const orderedPlaces = planKinds.length > 0 ? (({ suited, others }) => [...suited, ...others])(placesFor(planKinds, savedPlaces)) : savedPlaces;

  // For the Where box: your saved places (by nickname), then places from your past events.
  const placeSuggestions = [
    ...orderedPlaces.map((place) => {
      const words = locationLabel(place.address);
      return { key: `saved:${place.id}`, label: place.name, detail: words && words !== place.name ? words : undefined, value: placeForEvent(place), saved: true };
    }),
    ...places
      .filter((used) => !savedPlaces.some((saved) => sameText(saved.address, used)))
      .map((used) => ({ key: `used:${used}`, label: locationLabel(used), value: used })),
  ];

  /** One of the ideas becomes the plan (Free time becomes an event; an event takes its name, icon and place). */
  const makePlan = (idea: BlockIdea) =>
    setForm((f) => ({
      ...f,
      type: "join",
      emoji: idea.emoji?.trim() || f.emoji || DOOR_ICON,
      title: idea.title,
      location: idea.place ?? f.location,
    }));
  const originalIdeas = JSON.stringify(editing ? readIdeas(editing.block.ideas) : []);

  // Any time of day, not only the hours the week grid draws; the end may be on the next day.
  const startOptions = useMemo(() => timeOptions(0, 1440 - SNAP_MINUTES, form.startMin), [form.startMin]);
  const endOptions = useMemo(
    () => timeOptions(form.startMin + MIN_BLOCK_MINUTES, form.startMin + MAX_BLOCK_MINUTES, form.endMin),
    [form.startMin, form.endMin],
  );

  /** Free → Event: a note typed on the Free block is kept as the title, and it gets a picture. */
  const changeType = (type: BlockType) =>
    setForm((f) => {
      if (type === f.type) return f;
      if (type === "join") {
        const emoji = f.emoji || DOOR_ICON;
        const bare = !f.picturePath && !f.pictureFile && !f.presetId;
        return {
          ...f,
          type,
          emoji,
          presetId: bare ? presetFor(f.title, seed) : f.presetId,
          autoPicture: bare || f.autoPicture,
        };
      }
      // Join me → Free: an automatic event title makes no sense as a note.
      return { ...f, type, title: isAutomaticTitle(f.title) ? "" : f.title };
    });

  const changeStart = (startMin: number) =>
    setForm((f) => {
      // Keep the length; that may now carry it past midnight, which is fine.
      const length = Math.min(MAX_BLOCK_MINUTES, Math.max(MIN_BLOCK_MINUTES, f.endMin - f.startMin));
      return { ...f, startMin, endMin: startMin + length };
    });

  /** Where a block was, on its first day and the next one (for a block running past midnight). */
  const wasAt = (startIso: string, endIso: string) => {
    const start = utcToZoned(startIso, zone);
    const end = utcToZoned(endIso, zone);
    const endMin = start.dayKey === end.dayKey ? end.minutes : end.minutes + 1440;
    return [
      { dayKey: start.dayKey, startMin: start.minutes, endMin: Math.min(endMin, 1440) },
      { dayKey: addDays(start.dayKey, 1), startMin: 0, endMin: Math.max(0, endMin - 1440) },
    ] as const;
  };

  const validate = (f: Form): string | null => {
    if (f.endMin <= f.startMin) return "The end time must be after the start time.";
    if (f.endMin - f.startMin > MAX_BLOCK_MINUTES) return "A block can be at most 24 hours long.";
    // This day, and the next one for a block that runs past midnight.
    const mine = expandBlocks(blocks.filter((b) => b.owner_id === userId), userId, zone, f.dayKey, 2);
    // Where it was before this edit (Free time that already covered one of your events may keep doing so).
    const was = editing && editing.block.type === f.type ? wasAt(editing.occurrence.startIso, editing.occurrence.endIso) : undefined;
    const conflict =
      findConflict({ dayKey: f.dayKey, type: f.type, startMin: f.startMin, endMin: f.endMin }, mine, editing?.block.id, was?.[0]) ??
      (f.endMin > 1440
        ? findConflict(
            { dayKey: addDays(f.dayKey, 1), type: f.type, startMin: 0, endMin: f.endMin - 1440 },
            mine,
            editing?.block.id,
            was?.[1],
          )
        : undefined);
    if (conflict) {
      return `${formatDayKey(conflict.dayKey)}: ${describeConflict(f.type, conflict)}`;
    }
    return null;
  };

  /**
   * Who it's shared with, following "who can see it": open to anyone goes to
   * all your connections; private keeps only the people already on it (those
   * who opened the link, or were picked), and no groups.
   */
  const audienceFor = (f: Form): AudienceValue => {
    if (f.type !== "join" || f.visibility === "people") return f.audience;
    if (f.visibility === "open") return { audience: "all_connections", userIds: [], groupIds: f.audience.groupIds };
    const kept = f.audience.audience === "custom" ? f.audience.userIds : (editing?.block.shared_user_ids ?? []);
    return { audience: "custom", userIds: kept, groupIds: [] };
  };

  const toDraft = (f: Form): BlockDraft => ({
    type: f.type,
    start_at: zonedToUtc(f.dayKey, f.startMin, zone),
    end_at: zonedToUtc(f.dayKey, f.endMin, zone),
    tz: zone,
    repeat_weekly: f.repeat,
    title: f.title,
    // The icon comes from the activity picked; without one, wheet's open door.
    emoji: f.emoji.trim() || DOOR_ICON,
    location: f.location,
    description: f.description,
    rsvp_enabled: f.rsvp,
    audience: audienceFor(f).audience,
    shared_user_ids: audienceFor(f).userIds,
    shared_group_ids: audienceFor(f).groupIds,
    // Free time's ideas, or an event's options to vote on. Only sent when they changed, so this works before the ideas column exists.
    ideas: (f.type === "free" || f.type === "join") && JSON.stringify(f.ideas) !== originalIdeas ? f.ideas : undefined,
  });

  /** `quiet`: from the drop-down, which closes straight away while this finishes. */
  const save = async (invite: boolean, quiet = false) => {
    const problem = validate(form);
    setError(problem);
    if (problem) return;

    const originalPicture = editing?.block.picture_path ?? null;
    setBusy(true);
    try {
      let blockId: string;
      let occurrence = 0;

      // A weekly event: ask first, so nothing is uploaded if the person backs out.
      const repeating = state.mode === "edit" && state.block.repeat_weekly && form.repeat;
      const scope = repeating
        ? await choose({
            title: "This repeats weekly",
            body: "Apply your changes to just this one, or to every week?",
            choices: [
              { value: "one", label: "Just this one", variant: "stone" },
              { value: "all", label: "Every week", variant: "free" },
            ],
          })
        : null;
      if (repeating && !scope) return;

      // The picture: upload a new one (yours, or a copy of a photo preset; an animated one is kept by name);
      // otherwise only mention it if it was removed.
      const isJoinNow = form.type === "join";
      const nextPicture = !isJoinNow
        ? null
        : form.pictureFile
          ? await uploadPicture(form.pictureFile)
          : form.presetId
            ? presetById(form.presetId)?.animated
              ? presetPath(form.presetId)
              : await uploadPicture(await presetFile(form.presetId))
            : form.picturePath;
      // The extra pictures: new ones uploaded, in the order shown.
      const originalGallery = editing?.block.gallery_paths ?? [];
      const nextGallery = isJoinNow ? await Promise.all(form.gallery.map((item) => (item.file ? uploadPicture(item.file) : (item.path as string)))) : [];
      // The look and who can see it: only sent when they changed (so saving works before the event pages database file is run).
      const originalStyle = editing ? readStyle(editing.block.style) : {};
      const nextStyle = isJoinNow ? form.style : {};
      const nextVisibility: Visibility = isJoinNow ? form.visibility : "people";
      const draft: BlockDraft = {
        ...toDraft(form),
        picture_path: nextPicture !== originalPicture ? nextPicture : undefined,
        gallery_paths: JSON.stringify(nextGallery) !== JSON.stringify(originalGallery) ? nextGallery : undefined,
        style: JSON.stringify(nextStyle) !== JSON.stringify(originalStyle) ? nextStyle : undefined,
        visibility: nextVisibility !== readVisibility(editing?.block.visibility) ? nextVisibility : undefined,
      };

      if (state.mode === "create") {
        blockId = await actions.create(draft);
      } else if (!repeating) {
        // A one-off block, or a weekly one being turned into a one-off.
        await actions.update(state.block, draft);
        blockId = state.block.id;
      } else {
        if (scope === "one") {
          blockId = await actions.detachOccurrence(state.block, state.occurrence.index, { ...draft, repeat_weekly: false });
        } else {
          // The form shows one week; shift the whole series by the same amount.
          const times = shiftSeries({ ...state.block, tz: zone }, state.occurrence.index, draft.start_at, draft.end_at);
          await actions.update(state.block, { ...draft, ...times });
          blockId = state.block.id;
          occurrence = state.occurrence.index;
        }
      }
      if (!quiet) toast("Saved", "success");
      if (draft.picture_path !== undefined) void removeEventPictureIfUnused(originalPicture);
      // Extra pictures taken off: their files can go (unless something else still shows them).
      for (const path of originalGallery) if (!nextGallery.includes(path) && isStoredPicture(path)) void removeEventPictureIfUnused(path);
      onSaved({ blockId, occurrence, invite, type: form.type, quiet });
    } catch (failure) {
      toastError(
        isEventPagesNotSetUp(failure)
          ? "Event pages (backgrounds, title styles, more pictures, who can see it, animated pictures) are not switched on yet: the newest database file has to be run in Supabase (see README)."
          : isPicturesNotSetUp(failure)
          ? "Event pictures are not switched on yet: the newest database file has to be run in Supabase (see README)."
          : isIdeasNotSetUp(failure)
            ? "Ideas are not switched on yet: the newest database file has to be run in Supabase (see README)."
            : failure,
        "Could not save. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!editing) return;
    const { block, occurrence } = editing;
    try {
      let deletedBlock = !block.repeat_weekly;
      if (!block.repeat_weekly) {
        await actions.remove(block);
      } else {
        const scope = await choose({
          title: "Delete which ones?",
          body: "This block repeats weekly.",
          choices: [
            { value: "one", label: "Just this one", variant: "stone" },
            { value: "following", label: "This and later", variant: "stone" },
            { value: "all", label: "Every week", variant: "danger" },
          ],
        });
        if (!scope) return;
        if (scope === "one") await actions.skipOccurrence(block, occurrence.index);
        else if (scope === "following") await actions.endSeriesAt(block, occurrence.index);
        else {
          await actions.remove(block);
          deletedBlock = true;
        }
      }
      onClose();
      // The whole event is gone: its picture file can go too (unless a split-off week still uses it).
      if (deletedBlock) void removeEventPictureIfUnused(block.picture_path);
      if (block.type === "free" && !block.repeat_weekly) {
        // Free time is cheap to restore exactly; an event's answers and chat would be lost, so no Undo there.
        toast("Deleted.", "info", {
          label: "Undo",
          onClick: () => void actions.create(draftFromBlock(block)).catch((failure) => toastError(failure)),
        });
      } else {
        toast("Deleted.");
      }
    } catch (failure) {
      toastError(failure, "Could not delete. Please try again.");
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save(false);
  };

  const footer = (
    <>
      {editing && (
        <Button variant="danger" icon="trash" onClick={remove} disabled={busy} className="mr-auto">
          Delete
        </Button>
      )}
      {/* a mara pops up behind it after a few seconds, to point it out */}
      <MaraNudge
        message={
          <>
            Psst!
            <br />
            Invite friends
          </>
        }
      >
        <Button variant="dark" icon="send" onClick={() => save(true)} disabled={busy}>
          {editing ? "Save & invite by text" : "Save & invite"}
        </Button>
      </MaraNudge>
      <Button type="submit" form={`${ids}-form`} variant={isJoin ? "join" : "free"} icon="check" busy={busy}>
        Save
      </Button>
    </>
  );

  /** Free ⇄ Event. An event is a whole page, so switching to Event opens it (from the drop-down too). */
  const switchType = (type: BlockType) => {
    changeType(type);
    if (type === "join") setExpanded(true);
  };
  const typeToggle = (
    <Toggle
      label="Event"
      value={form.type}
      onChange={switchType}
      left={{ value: "free", label: "Free", activeClass: "tile-free" }}
      right={{ value: "join", label: "Event", activeClass: "tile-join" }}
    />
  );
  const locationField = (id: string, compact = false) => (
    <LocationField
      id={id}
      compact={compact}
      value={form.location}
      onChange={(location) => set("location", location)}
      placeholder="Location"
      suggestions={placeSuggestions}
      onManage={() => setPlacesOpen("manage")}
    />
  );

  // When: the day (with its weekday), from and to, on one line where there's room.
  const whenFields = (
        <fieldset>
          <legend className="label">When</legend>
          <div className="flex flex-wrap items-center gap-2">
            {/* The weekday and date; tapping opens the day picker. */}
            <button
              type="button"
              id={`${ids}-day`}
              aria-label={`Date: ${formatDayKey(form.dayKey, "long")}. Change the day`}
              aria-haspopup="dialog"
              onClick={() => setPickingDay(true)}
              className="field flex min-w-0 flex-[1_1_9rem] cursor-pointer items-center justify-between gap-2 text-left !text-[20px] sm:w-[10.5rem] sm:flex-none"
            >
              <span className="truncate">{formatDayKey(form.dayKey)}</span>
              <PixelIcon name="day" size={14} className="shrink-0 text-ink-faint" />
            </button>
            <span className="flex min-w-0 flex-[1_1_13rem] items-center gap-1 sm:flex-none">
              <label htmlFor={`${ids}-start`} className="sr-only">From</label>
              <select id={`${ids}-start`} className="field w-auto min-w-0 flex-1 !px-2 !text-[20px] sm:w-[6rem] sm:flex-none" value={form.startMin} onChange={(e) => changeStart(Number(e.target.value))}>
                {startOptions.map((m) => (
                  <option key={m} value={m}>{formatMinutes(m)}</option>
                ))}
              </select>
              <span className="text-ink-dim" aria-hidden="true">–</span>
              <label htmlFor={`${ids}-end`} className="sr-only">To</label>
              <select id={`${ids}-end`} className="field w-auto min-w-0 flex-1 !px-2 !text-[20px] sm:w-[6rem] sm:flex-none" value={form.endMin} onChange={(e) => set("endMin", Number(e.target.value))}>
                {endOptions.map((m) => (
                  <option key={m} value={m}>{endLabel(m)}</option>
                ))}
              </select>
            </span>
          </div>
          {form.repeat && (
            <p className="mt-1 text-[16px] text-ink-faint">Repeats every {formatDayKey(form.dayKey, "long").split(",")[0]}.</p>
          )}
        </fieldset>
  );
  // Where, with your saved places and ones you've used before (click into the empty box; typing narrows them).
  const placeField = (
            <div>
              <label htmlFor={`${ids}-location`} className="sr-only">Location</label>
              {/* Click into the empty box for your saved places and ones you've used before; typing narrows them. */}
              {locationField(`${ids}-location`)}
              {form.location.trim() !== "" && !savedPlaces.some(isChosen) && (
                <button type="button" className="btn btn-sm tile tile-dark mt-2" onClick={() => setPlacesOpen("save")}>
                  <PixelIcon name="plus" size={11} />
                  Save this place
                </button>
              )}
            </div>
  );

  /** Free time's window (an event is a whole page instead: see below). */
  const details = (
      <form id={`${ids}-form`} onSubmit={submit} className="space-y-5">
        <div className="flex items-center gap-3">
          {typeToggle}
          <p className="text-[17px] leading-tight text-ink-faint">You&apos;re available. Friends see your face over this time.</p>
        </div>
        <div>
          <label htmlFor={`${ids}-note`} className="sr-only">Note</label>
          <input id={`${ids}-note`} className="field" value={form.title} maxLength={80} placeholder="Add a note (optional)" onChange={(e) => set("title", e.target.value)} />
        </div>
        {whenFields}
        <fieldset>
          <legend className="label">Shared with</legend>
          <AudiencePicker value={form.audience} onChange={(audience) => set("audience", audience)} connections={connections} groups={groups} />
        </fieldset>
        {liveBlock && onFindIdeas && <FreeIdeas block={liveBlock} onFind={() => onFindIdeas(liveBlock, editing?.occurrence.index ?? 0)} />}
        {error && (
          <p className="text-danger" role="alert">
            {error}
          </p>
        )}
      </form>
  );

  /** Close the drop-down, saving what was changed (in the background: the block updates at once). */
  const dismissDrop = () => {
    if (fingerprint(form) === start.print) {
      onClose();
      return;
    }
    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    onClose();
    void save(false, true);
  };
  const inviteFromDrop = () => {
    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    onClose();
    void save(true, true);
  };

  if (anchor && !expanded) {
    // The details, dropped down from the block: the day and time are already set by where it is.
    return (
      <AnchoredBox anchor={anchor} width={380} onDismiss={dismissDrop} label={isJoin ? form.title.trim() || "Event" : "Free time"} className="block-drop max-h-[min(85dvh,40rem)]">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            dismissDrop();
          }}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="flex items-center gap-2 border-b-2 border-black bg-panel-2 px-2 py-1.5">
            {typeToggle}
            <span className="min-w-0 flex-1 text-right text-[15px] leading-tight text-ink-faint">
              <span className="block truncate">{formatDayKey(form.dayKey)}</span>
              <span className="block truncate">{formatSpan(form.dayKey, form.startMin, form.endMin)}</span>
            </span>
            <button type="button" className="btn tile tile-dark !min-h-[30px] !w-8 shrink-0 !p-0" onClick={dismissDrop} aria-label="Close" title="Close">
              <PixelIcon name="x" size={11} />
            </button>
          </div>
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-2">
            {isJoin ? (
              <>
                <CoverPicture value={picture} {...pictureHandlers} className="aspect-[3/1]" />
                <input aria-label="Title" className="field" value={form.title} maxLength={80} placeholder="Title" spellCheck={false} onChange={(e) => setTitle(e.target.value)} />
                {locationField(`${ids}-drop-location`, true)}
                <textarea
                  aria-label="Details"
                  className="field"
                  rows={2}
                  value={form.description}
                  maxLength={2000}
                  placeholder="Add details here"
                  onChange={(e) => set("description", e.target.value)}
                />
              </>
            ) : (
              <input aria-label="Note" className="field" value={form.title} maxLength={80} placeholder="Add a note (optional)" onChange={(e) => set("title", e.target.value)} />
            )}
            {!isJoin && liveBlock && onFindIdeas && (
              <FreeIdeas
                block={liveBlock}
                onFind={() => {
                  // Keep the note (if changed), then look at ideas for this time.
                  dismissDrop();
                  onFindIdeas(liveBlock, editing?.occurrence.index ?? 0);
                }}
              />
            )}
            {error && (
              <p className="text-danger" role="alert">
                {error}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 border-t-2 border-black bg-panel-2 p-2">
            <IconButton icon="trash" label="Delete" onClick={remove} className="!min-h-[38px] !w-10" size={13} />
            <button type="button" className="btn-ghost" onClick={() => setExpanded(true)} title="The time, who it's shared with, and the chat">
              More
            </button>
            <span className="flex-1" />
            {isJoin && (
              <Button variant="dark" icon="send" onClick={inviteFromDrop}>
                Invite
              </Button>
            )}
            <Button type="submit" variant={isJoin ? "join" : "free"} icon="check">
              Done
            </Button>
          </div>
        </form>
        <PlacesDialog open={placesOpen !== null} onClose={() => setPlacesOpen(null)} />
      </AnchoredBox>
    );
  }

  /** Leaving the event page: what was typed is kept (saved in the background), as with the drop-down. */
  const leavePage = () => {
    if (fingerprint(form) === start.print) {
      onClose();
      return;
    }
    const problem = validate(form);
    if (problem) {
      // It can't be saved as it is (it would overlap another of yours): stay, and say why where it can be seen.
      setError(problem);
      toastError(problem);
      return;
    }
    onClose();
    void save(false, true);
  };

  if (isJoin && expanded) {
    const who = VISIBILITY.find((v) => v.value === form.visibility) ?? VISIBILITY[1];
    return (
      <>
        <EventPageShell
          label={form.title.trim() || (editing ? "Event" : "New event")}
          style={form.style}
          pictureSrc={coverSrc}
          seed={seed}
          onBack={leavePage}
          actions={
            <button type="button" className="btn tile tile-dark !min-h-[40px]" onClick={() => setStyling(true)}>
              <PixelIcon name="star" size={13} />
              Customize
            </button>
          }
          footer={
            <div className="flex items-center gap-2">
              {editing && <IconButton icon="trash" label="Delete" onClick={remove} className="!min-h-[44px] !w-11" size={14} />}
              <span className="flex-1" />
              {/* a mara pops up behind it after a few seconds, to point it out */}
              <MaraNudge
                message={
                  <>
                    Psst!
                    <br />
                    Invite friends
                  </>
                }
              >
                <Button variant="dark" icon="send" onClick={() => save(true)} disabled={busy}>
                  Invite
                </Button>
              </MaraNudge>
              <Button type="submit" form={`${ids}-form`} variant="join" icon="check" busy={busy}>
                Save
              </Button>
            </div>
          }
        >
          <form id={`${ids}-form`} onSubmit={submit} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {typeToggle}
              <span className="bg-black/45 px-2 py-0.5 text-[16px] text-white">{who.label}</span>
            </div>
            <CoverPicture value={picture} {...pictureHandlers} className="aspect-[4/3]" />
            <EventTitle text={form.title} style={form.style} onChange={setTitle} id={`${ids}-title`} />
            <EventCard>
              {whenFields}
              <div>
                <div className="label">Where</div>
                {placeField}
              </div>
            </EventCard>
            <EventCard>
              <label htmlFor={`${ids}-description`} className="label !mb-0">
                Details
              </label>
              <textarea
                id={`${ids}-description`}
                className="field"
                rows={4}
                value={form.description}
                maxLength={2000}
                placeholder="Add a description of your event"
                onChange={(e) => set("description", e.target.value)}
              />
            </EventCard>
            <EventCard>
              <div className="label !mb-0">More pictures</div>
              <GalleryEditor items={form.gallery} onChange={(gallery) => set("gallery", gallery)} />
            </EventCard>
            <EventCard>
              <fieldset>
                <legend className="label">Who can see it</legend>
                <div role="radiogroup" aria-label="Who can see it" className="grid gap-2 sm:grid-cols-3">
                  {VISIBILITY.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={form.visibility === option.value}
                      onClick={() => set("visibility", option.value)}
                      className={`btn tile ${form.visibility === option.value ? "tile-join" : "tile-dark"}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[17px] text-ink-faint">{who.hint}</p>
                {form.visibility === "people" && (
                  <div className="mt-2">
                    <AudiencePicker value={form.audience} onChange={(audience) => set("audience", audience)} connections={connections} groups={groups} />
                  </div>
                )}
                {form.visibility !== "people" && (
                  <p className="mt-1 text-[17px] text-ink-dim">Get the link with Invite.</p>
                )}
              </fieldset>
            </EventCard>
            {error && (
              <p className="panel p-3 text-danger" role="alert">
                {error}
              </p>
            )}
          </form>
          {editing && (
            <div className="panel p-3">
              <EditorChat block={editing.block} occurrence={editing.occurrence} chatTo={editing.chatTo ?? null} focus={Boolean(editing.focusChat)} zone={zone} />
            </div>
          )}
        </EventPageShell>
        {dayPicker}
        {styling && (
          <StylePanel
            value={form.style}
            onChange={(style) => set("style", style)}
            pictureSrc={coverSrc}
            seed={seed}
            title={form.title}
            onClose={() => setStyling(false)}
          />
        )}
        <PlacesDialog
          open={placesOpen !== null}
          onClose={() => setPlacesOpen(null)}
          suggestedAddress={placesOpen === "save" ? form.location.trim() : undefined}
        />
      </>
    );
  }

  return (
    <Dialog
      open
      onClose={onClose}
      title={isJoin ? (editing ? "Edit event" : "New event") : editing ? "Free time" : "New free time"}
      footer={footer}
    >
      {details}
      {/* The block's chat (outside the form: it has its own message box). */}
      {editing && (
        <EditorChat block={editing.block} occurrence={editing.occurrence} chatTo={editing.chatTo ?? null} focus={Boolean(editing.focusChat)} zone={zone} />
      )}
      {/* Last: ideas. For an event, activities to give it an icon and name, and real places near home; for Free time, ideas friends can pick. */}
      {SHOW_IDEAS && <section aria-label="Ideas" className="mt-5 space-y-2 border-t-2 border-black pt-4">
        <div className="label !mb-0 flex items-center gap-2">
          <PixelIcon name="bulb" size={12} />
          Ideas
        </div>
        {isJoin ? (
          <>
            <ul className="flex flex-wrap items-center gap-2">
              {planOptions.map((option) => (
                <li key={option.key} className="max-w-full">
                  <OptionChip option={option} onPick={choosePlan} pressed={option.key === planKey} />
                </li>
              ))}
              <li>
                <button type="button" className="btn btn-sm tile tile-dark" onClick={() => setPlanPickerOpen(true)}>
                  <PixelIcon name="bulb" size={11} />
                  More ideas
                </button>
              </li>
              <li>
                <button type="button" className="btn-ghost" onClick={() => setActivitiesOpen(true)}>
                  Manage
                </button>
              </li>
            </ul>
            {/* Real places for the idea (or anything), near Home, from Google Maps. */}
            {isMovieIdea(planName ?? form.title) && (
              <button type="button" className="btn btn-sm tile tile-dark mr-2" onClick={() => setMoviesOpen(true)}>
                <span aria-hidden="true">🎬</span>
                Find a movie
              </button>
            )}
            <button type="button" className="btn btn-sm tile tile-dark" onClick={() => setFinderOpen(true)}>
              <PixelIcon name="globe" size={12} />
              {planName && placeQueryFor(planName) ? `Find places for ${planName.toLowerCase()} near home` : "Find a place near home"}
            </button>
            <p className="text-[16px] text-ink-faint">Tap an idea to give the event its icon and name.</p>
            {/* Options for friends to vote on, as on Free time. */}
            <div className="space-y-2 pt-2">
              <div className="label !mb-0">Options to vote on</div>
              <IdeasField
                forEvent
                ideas={form.ideas}
                onChange={(next) => set("ideas", next)}
                block={editing?.block ?? null}
                occurrence={editing?.occurrence.index ?? 0}
                dayKey={form.dayKey}
                startMin={form.startMin}
                endMin={form.endMin}
                onMakePlan={makePlan}
              />
            </div>
          </>
        ) : (
          <IdeasField
            ideas={form.ideas}
            onChange={(next) => set("ideas", next)}
            block={editing?.block ?? null}
            occurrence={editing?.occurrence.index ?? 0}
            dayKey={form.dayKey}
            startMin={form.startMin}
            endMin={form.endMin}
            onMakePlan={makePlan}
          />
        )}
      </section>}
      {dayPicker}
      <ActivitiesDialog open={activitiesOpen} onClose={() => setActivitiesOpen(false)} />
      {moviesOpen && (
        <MovieFinder
          start={movieListFor(planName ?? form.title)}
          pickLabel="Use this movie"
          onClose={() => setMoviesOpen(false)}
          onPick={(movie, inTheaters) => {
            setMoviesOpen(false);
            setForm((f) => ({
              ...f,
              title: `${(planName ?? (f.title.trim() || "Movie")).replace(/:.*$/, "")}: ${movie.title}`.slice(0, 80),
              description: [f.description.trim(), movieDetails(movie, inTheaters)].filter(Boolean).join("\n\n").slice(0, 2000),
            }));
          }}
        />
      )}
      {finderOpen && (
        <PlaceFinder
          activity={planName}
          onClose={() => setFinderOpen(false)}
          onPick={(place) => {
            set("location", locationForPlace(place));
            setFinderOpen(false);
          }}
        />
      )}
      {planPickerOpen && (
        <IdeaPicker
          title="Ideas"
          chosen={planKey ? [form.title] : []}
          isChosen={(option) => option.key === planKey || (Boolean(planKey) && isPlan(option))}
          onPick={(option) => choosePlan(isPlan(option) && planKey ? { ...option, key: planKey } : option)}
          onClose={() => setPlanPickerOpen(false)}
        />
      )}
      <PlacesDialog
        open={placesOpen !== null}
        onClose={() => setPlacesOpen(null)}
        suggestedAddress={placesOpen === "save" ? form.location.trim() : undefined}
      />
    </Dialog>
  );
}

/**
 * The bottom of the editor: for an event, who's in; then the block's chat,
 * so it can be read and answered right where the block is edited.
 */
function EditorChat({
  block,
  occurrence,
  chatTo,
  focus,
  zone,
}: {
  block: CalendarBlock;
  occurrence: Occurrence;
  chatTo: string | null;
  focus: boolean;
  zone: string;
}) {
  const chat = useBlockChat(block, occurrence.index);
  const [to, setTo] = useState<ChatTarget>(chatTo ?? CHAT_EVERYONE);
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    if (focus) section.current?.scrollIntoView({ block: "start" });
  }, [focus]);

  const answers = block.rsvps.filter((r) => r.occurrence === occurrence.index);
  const going = answers.filter((r) => r.status === "in").map((r) => chat.people.get(r.user_id));
  const notGoing = answers.filter((r) => r.status === "out").length;

  return (
    <section ref={section} aria-label="Chat" className="mt-5 space-y-3 border-t-2 border-black pt-4">
      {block.type === "join" && block.rsvp_enabled && (
        <div className="flex flex-wrap items-center gap-2 text-[18px] text-ink-dim">
          <span className="label !mb-0">Who&apos;s in</span>
          {going.length === 0 ? (
            <span>Nobody yet.</span>
          ) : (
            <>
              <AvatarStack people={going} size={24} max={6} />
              <span title={going.map((p) => p?.name ?? "Someone").join(", ")}>
                {going.length} in{notGoing > 0 ? ` · ${notGoing} can't` : ""}
              </span>
            </>
          )}
        </div>
      )}
      <div className="label !mb-0">Chat</div>
      <ChatList chat={chat} block={block} zone={zone} />
      <ChatBox chat={chat} block={block} to={to} onTo={setTo} autoFocus={focus} />
    </section>
  );
}
