import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../app/AppProvider';
import { useCatalog } from '../app/CatalogProvider';
import { MODELS } from '../data/models';
import type { Prompt } from '../data/types';
import { compressImage, validateImageFile } from '../lib/image';
import { publishPost, updatePost } from '../lib/posts';
import { fieldErrors, postSchema, validate } from '../lib/validation';
import { FormMessage, SelectField, TextAreaField } from './Field';
import { GlassButton } from './ui/Glass';

const BODY_MAX = 4000;
const CAPTION_MAX = 300;

/** Create form (no `initial`) or edit form (`initial` given; the image stays as published). */
export default function PostForm({ userId, initial }: { userId: string; initial?: Prompt }) {
  const { t, lang } = useApp();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const editing = !!initial;

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [body, setBody] = useState(initial?.body ?? '');
  const [caption, setCaption] = useState(initial?.caption ?? '');
  const [model, setModel] = useState(initial?.model ?? MODELS[0]);
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const effectiveCategory = categoryId || catalog.categories[0]?.id || '';
  const modelOptions = MODELS.includes(model) ? MODELS : [model, ...MODELS];
  const shownImage = preview ?? initial?.imageUrl ?? null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const v = validate(postSchema, { body, caption, model, categoryId: effectiveCategory });
    const imageProblem = editing ? null : validateImageFile(file);
    if (!v.ok || imageProblem) {
      setErrors(fieldErrors({ ...(v.ok ? {} : v.errors), ...(imageProblem ? { image: imageProblem } : {}) }, t.errors));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      let targetId: string;
      if (initial) {
        const err = await updatePost(initial.id, v.data);
        if (err) {
          setFormError(t.authErrors[err] ?? t.authErrors.unknown);
          return;
        }
        targetId = initial.id;
      } else {
        let image;
        try {
          image = await compressImage(file as File);
        } catch {
          setFormError(t.authErrors.upload_failed);
          return;
        }
        const r = await publishPost(userId, v.data, image);
        if ('error' in r) {
          setFormError(t.authErrors[r.error] ?? t.authErrors.unknown);
          return;
        }
        targetId = r.id;
      }
      await catalog.refresh();
      navigate(`/prompt/${targetId}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="space-y-2">
        <span className="block font-medium">{t.imageLabel}</span>
        <div className="glass glass-card grid min-h-56 place-items-center overflow-hidden p-3">
          {shownImage ? (
            <img src={shownImage} alt="" className="max-h-96 w-full rounded-2xl object-contain" />
          ) : (
            <p className="px-4 text-center text-muted">{t.imageHint}</p>
          )}
        </div>
        {editing ? (
          <p className="text-sm text-muted">{t.imageFixed}</p>
        ) : (
          <>
            <input
              id="image"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e: ChangeEvent<HTMLInputElement>) => setFile(e.target.files?.[0] ?? null)}
              aria-describedby={errors.image ? 'image-err' : undefined}
            />
            <label htmlFor="image" className="glass glass-ctrl btn cursor-pointer">
              {file ? t.imageChange : t.imagePick}
            </label>
          </>
        )}
        {errors.image && <p id="image-err" role="alert" className="text-sm" style={{ color: 'var(--danger)' }}>{errors.image}</p>}
      </div>

      <TextAreaField
        id="body"
        label={t.bodyLabel}
        rows={7}
        dir="auto"
        placeholder={t.bodyPlaceholder}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        counter={t.chars(body.trim().length, BODY_MAX)}
        error={errors.body}
      />
      <TextAreaField
        id="caption"
        label={t.captionLabel}
        rows={3}
        dir="auto"
        placeholder={t.captionPlaceholder}
        hint={t.captionHint}
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        counter={t.chars(caption.trim().length, CAPTION_MAX)}
        error={errors.caption}
      />
      <SelectField id="model" label={t.modelPick} value={model} onChange={(e) => setModel(e.target.value)} error={errors.model}>
        {modelOptions.map((m) => (
          <option key={m} value={m}>{m}</option>
        ))}
      </SelectField>
      <SelectField id="category" label={t.categoryPick} value={effectiveCategory} onChange={(e) => setCategoryId(e.target.value)} error={errors.categoryId}>
        {catalog.categories.map((c) => (
          <option key={c.id} value={c.id}>{c[lang]}</option>
        ))}
      </SelectField>

      {formError && <FormMessage kind="error">{formError}</FormMessage>}
      <div className="flex gap-3">
        <GlassButton type="submit" variant="primary" className="flex-1" disabled={busy}>
          {busy ? t.publishing : editing ? t.saveBtn : t.publishBtn}
        </GlassButton>
        <GlassButton onClick={() => navigate(-1)} disabled={busy}>{t.cancel}</GlassButton>
      </div>
    </form>
  );
}
