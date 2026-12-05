"use client";

import { ArrowDown, ImageOff, Images, NotebookText, Plus } from "lucide-react";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { notify } from "@/components/professor/appearance/notify";
import { CourseFactsCard } from "@/components/site/course-facts-card";
import { CourseInfo } from "@/components/site/course-info";
import { CourseUnavailable } from "@/components/site/course-unavailable";
import { EmptyState } from "@/components/site/empty-state";
import { Gallery } from "@/components/site/gallery";
import { HeroBanner } from "@/components/site/hero-banner";
import { ProfessorModeBar } from "@/components/site/professor-mode-bar";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { SkipLink } from "@/components/site/skip-link";
import { UnitsContent } from "@/components/site/units-content";
import { WelcomeCard } from "@/components/site/welcome-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { useRefresh } from "@/hooks/use-refresh";
import { unitsApi } from "@/lib/api/client";
import type { Course, CourseData, GalleryImage, Topic, Unit } from "@/lib/api/types";
import { CLASSROOM_SECTIONS, FALLBACK_COURSE_NAME, availableSections, sortUnits } from "@/lib/course";
import type { Session } from "@/lib/roles";
import { pluralize, toRoman } from "@/lib/utils";
import { BannerEditor, type BannerPreview } from "./banner-editor";
import { ContentEditor } from "./content-editor";
import { CourseEditor, type CourseSection } from "./course-editor";
import { DeleteDialog, type DeleteTarget } from "./delete-dialog";
import { EditModeToggle } from "./edit-mode-toggle";
import { EditableZone } from "./editable-zone";
import { GalleryEditor, type GalleryFocus } from "./gallery-editor";
import { ImageQuickActions, TopicQuickActions, UnitQuickActions } from "./quick-actions";
import { TopicDialog, type TopicDialogState } from "./topic-dialog";
import { UnitDialog, type UnitDialogState } from "./unit-dialog";
import { useHeaderOffset } from "./use-header-offset";
import { useOptimisticList } from "./use-optimistic-list";

type ProfessorViewProps = {
  session: Session;
  data: CourseData | null;
  gallery: GalleryImage[];
  /** Botones del header (Apariencia). */
  headerActions?: ReactNode;
};

type EditorState =
  | { id: "banner" }
  | { id: "course"; section: CourseSection }
  | { id: "gallery"; focus: GalleryFocus | null }
  | { id: "content" };

/**
 * Vista del profesor: la misma página que ven los estudiantes más el modo
 * edición (zonas con pestaña "Editar …", acciones rápidas y editores).
 */
export function ProfessorView({ session, data, gallery, headerActions }: ProfessorViewProps) {
  useHeaderOffset();
  const { refresh } = useRefresh();

  const serverUnits = useMemo(() => sortUnits(data?.units ?? []), [data]);
  const serverImages = useMemo(() => [...gallery].sort((a, b) => a.position - b.position), [gallery]);
  const [course, updateCourse] = useOptimisticList<Course | null>(data?.course ?? null);
  const [units, updateUnits] = useOptimisticList(serverUnits);
  const [images, updateImages] = useOptimisticList(serverImages);

  const [editing, setEditing] = useState(false);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [bannerPreview, setBannerPreview] = useState<BannerPreview | null>(null);
  const [unitDialog, setUnitDialog] = useState<UnitDialogState>(null);
  const [topicDialog, setTopicDialog] = useState<TopicDialogState>(null);
  const [pendingDelete, setPendingDelete] = useState<DeleteTarget | null>(null);
  const [movingUnits, setMovingUnits] = useState(false);
  // Unidades con un cambio de publicación en curso (evita dobles envíos).
  const publishing = useRef(new Set<number>());

  const courseName = course?.name ?? FALLBACK_COURSE_NAME;
  const sections = availableSections(CLASSROOM_SECTIONS, course !== null);

  const open = (next: EditorState) => {
    setEditing(true);
    setEditor(next);
  };
  const closeEditor = () => {
    setEditor(null);
    setBannerPreview(null);
  };
  const openGallery = (focus: GalleryFocus | null = null) => open({ id: "gallery", focus });

  /* Unidades: publicar y ordenar (desde la página y desde el panel) */

  const togglePublish = async (unit: Unit, published: boolean) => {
    if (publishing.current.has(unit.id)) return;
    const name = `Unidad ${toRoman(unit.number)}`;
    const setPublished = (value: boolean) =>
      updateUnits((list) => list.map((item) => (item.id === unit.id ? { ...item, isPublished: value } : item)));
    publishing.current.add(unit.id);
    setPublished(published);
    try {
      await unitsApi.update(unit.id, { isPublished: published });
      if (!published) {
        notify.success(`${name} oculta`, {
          description: "Tus estudiantes la ven con candado, como «Disponible próximamente».",
        });
      } else if (unit.topics.length === 0) {
        notify.warning(`${name} publicada sin temas`, {
          description: "Tus estudiantes la ven vacía. Agrégale temas para que tenga contenido.",
        });
      } else {
        notify.success(`${name} publicada`, {
          description: `Tus estudiantes ya pueden ver sus ${pluralize(unit.topics.length, "tema", "temas")}.`,
        });
      }
      refresh();
    } catch (error) {
      setPublished(!published);
      notify.error(`No se pudo ${published ? "publicar" : "ocultar"} la ${name}`, error);
    } finally {
      publishing.current.delete(unit.id);
    }
  };

  const moveUnit = async (unit: Unit, delta: -1 | 1): Promise<boolean> => {
    const from = units.findIndex((item) => item.id === unit.id);
    const to = from + delta;
    if (movingUnits || from === -1 || to < 0 || to >= units.length) return false;
    const next = [...units];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    const renumbered = next.map((item, index) => ({ ...item, number: index + 1, position: index + 1 }));
    const previous = units;

    setMovingUnits(true);
    updateUnits(() => renumbered);
    try {
      await unitsApi.reorder(renumbered.map((item) => item.id));
      notify.success("Orden guardado", {
        id: "units-order",
        description: `«${unit.title}» ahora es la Unidad ${toRoman(to + 1)}.`,
      });
      refresh();
      return true;
    } catch (error) {
      updateUnits(() => previous);
      notify.error("No se pudo cambiar el orden", error, { id: "units-order" });
      refresh();
      return false;
    } finally {
      setMovingUnits(false);
    }
  };

  const handleDeleted = useCallback(
    (target: DeleteTarget) => {
      if (target.kind === "image") {
        updateImages((list) => list.filter((image) => image.id !== target.image.id));
      } else if (target.kind === "unit") {
        updateUnits((list) =>
          list
            .filter((unit) => unit.id !== target.unit.id)
            .map((unit, index) => ({ ...unit, number: index + 1, position: index + 1 })),
        );
      } else {
        updateUnits((list) =>
          list.map((unit) =>
            unit.id === target.unit.id
              ? { ...unit, topics: unit.topics.filter((topic) => topic.id !== target.topic.id) }
              : unit,
          ),
        );
      }
      refresh();
    },
    [refresh, updateImages, updateUnits],
  );

  const contentActions = {
    onAddUnit: () => setUnitDialog({ mode: "create" }),
    onEditUnit: (unit: Unit) => setUnitDialog({ mode: "edit", unit }),
    onDeleteUnit: (unit: Unit) => setPendingDelete({ kind: "unit", unit }),
    onTogglePublish: (unit: Unit, published: boolean) => void togglePublish(unit, published),
    onMoveUnit: moveUnit,
    onAddTopic: (unit: Unit) => setTopicDialog({ mode: "create", unit }),
    onEditTopic: (topic: Topic, unit: Unit) => setTopicDialog({ mode: "edit", unit, topic }),
    onDeleteTopic: (topic: Topic, unit: Unit) => setPendingDelete({ kind: "topic", topic, unit }),
  };

  // Los diálogos se montan dentro del panel abierto para que el foco quede atrapado en orden.
  const dialogHost = editor?.id === "content" || editor?.id === "gallery" ? editor.id : "page";
  const dialogs = (
    <>
      <UnitDialog
        state={unitDialog}
        nextNumber={Math.max(0, ...units.map((unit) => unit.number)) + 1}
        onClose={() => setUnitDialog(null)}
        onSaved={(unit, mode) => {
          updateUnits((list) =>
            mode === "create" ? [...list, unit] : list.map((item) => (item.id === unit.id ? unit : item)),
          );
          refresh();
        }}
        onMissing={refresh}
      />
      <TopicDialog
        state={topicDialog}
        onClose={() => setTopicDialog(null)}
        onSaved={(topic, unit, mode) => {
          updateUnits((list) =>
            list.map((item) =>
              item.id !== unit.id
                ? item
                : {
                    ...item,
                    topics:
                      mode === "create"
                        ? [...item.topics, topic]
                        : item.topics.map((current) => (current.id === topic.id ? topic : current)),
                  },
            ),
          );
          refresh();
        }}
        onMissing={refresh}
      />
      <DeleteDialog
        target={pendingDelete}
        units={units}
        onClose={() => setPendingDelete(null)}
        onDeleted={handleDeleted}
        onStale={refresh}
      />
    </>
  );

  const selectedZone =
    editor?.id === "banner"
      ? "banner"
      : editor?.id === "course"
        ? editor.section === "contacto"
          ? "footer"
          : "materia"
        : editor?.id === "gallery"
          ? "galeria"
          : editor?.id === "content"
            ? "contenido"
            : null;

  const banner = course
    ? (bannerPreview ?? {
        title: course.bannerTitle || course.name,
        subtitle: course.bannerSubtitle ?? "",
        overlay: course.bannerOverlay,
        imageUrl: course.bannerUrl,
      })
    : null;

  const hint = editing ? (
    <>
      <span className="md:hidden">Toca «Editar» en cada bloque.</span>
      <span className="hidden md:inline">
        Pasa el mouse sobre un bloque y usa su pestaña «Editar» para cambiarlo. Los cambios se guardan al instante.
      </span>
    </>
  ) : (
    <>
      <span className="md:hidden">Así lo ven tus estudiantes.</span>
      <span className="hidden md:inline">
        Así ven la página tus estudiantes. Activa «Editar página» para cambiar textos, fotos y unidades.
      </span>
    </>
  );

  return (
    <>
      <SkipLink />
      <SiteHeader
        courseName={courseName}
        links={sections}
        user={session}
        actions={headerActions}
        notice={
          <ProfessorModeBar hint={hint} active={editing}>
            <EditModeToggle editing={editing} onChange={setEditing} />
          </ProfessorModeBar>
        }
      />
      <main id="contenido-principal" tabIndex={-1} className="flex flex-1 flex-col">
        {course && banner ? (
          <>
            <EditableZone
              label="Editar banner"
              tone="dark"
              editing={editing}
              selected={selectedZone === "banner"}
              onEdit={() => open({ id: "banner" })}
            >
              <HeroBanner
                eyebrow="Asignatura · Semestre en curso"
                title={banner.title}
                subtitle={banner.subtitle}
                imageUrl={banner.imageUrl}
                imageAlt={`Fotografía de portada de ${course.name}`}
                overlay={banner.overlay}
                overlapBelow
                aside={<CourseFactsCard course={course} units={units} />}
                actions={
                  <>
                    <a href="#contenido" className={buttonVariants({ variant: "highlight", size: "lg" })}>
                      Ver contenido
                      <ArrowDown aria-hidden="true" />
                    </a>
                    <a href="#galeria" className={buttonVariants({ variant: "media", size: "lg" })}>
                      <Images aria-hidden="true" />
                      Ver galería
                    </a>
                  </>
                }
              />
            </EditableZone>
            <WelcomeCard
              user={session}
              units={units}
              message="Así ven la materia tus estudiantes. Con «Editar página» cambias el banner, los datos, el contenido y la galería; con «Apariencia», los colores y la tipografía."
            />
            <EditableZone
              label="Editar materia"
              editing={editing}
              selected={selectedZone === "materia"}
              onEdit={() => open({ id: "course", section: "materia" })}
            >
              <CourseInfo course={course} units={units} />
            </EditableZone>
            <EditableZone
              label="Editar contenido"
              editing={editing}
              selected={selectedZone === "contenido"}
              onEdit={() => open({ id: "content" })}
            >
              <UnitsContent
                units={units}
                actions={
                  editing ? (
                    <Button onClick={() => setUnitDialog({ mode: "create" })}>
                      <Plus aria-hidden="true" />
                      Nueva unidad
                    </Button>
                  ) : undefined
                }
                renderUnitActions={
                  editing
                    ? (unit) => {
                        const index = units.findIndex((item) => item.id === unit.id);
                        return (
                          <UnitQuickActions
                            unit={unit}
                            isFirst={index === 0}
                            isLast={index === units.length - 1}
                            onEdit={() => contentActions.onEditUnit(unit)}
                            onAddTopic={() => contentActions.onAddTopic(unit)}
                            onTogglePublish={() => void togglePublish(unit, !unit.isPublished)}
                            onMove={(delta) => void moveUnit(unit, delta)}
                            onDelete={() => contentActions.onDeleteUnit(unit)}
                          />
                        );
                      }
                    : undefined
                }
                renderTopicActions={
                  editing
                    ? (topic, unit) => (
                        <TopicQuickActions
                          topic={topic}
                          label={`${unit.number}.${unit.topics.findIndex((item) => item.id === topic.id) + 1}`}
                          onEdit={() => contentActions.onEditTopic(topic, unit)}
                          onDelete={() => contentActions.onDeleteTopic(topic, unit)}
                        />
                      )
                    : undefined
                }
                emptyState={
                  <EmptyState
                    className="mt-10"
                    icon={NotebookText}
                    title="Aún no hay unidades"
                    description="Organiza la materia en unidades y agrega los temas de cada una."
                    action={
                      <Button
                        onClick={() => {
                          setEditing(true);
                          setUnitDialog({ mode: "create" });
                        }}
                      >
                        <Plus aria-hidden="true" />
                        Agrega la primera unidad
                      </Button>
                    }
                  />
                }
              />
            </EditableZone>
            <EditableZone
              label="Editar galería"
              editing={editing}
              selected={selectedZone === "galeria"}
              onEdit={() => openGallery()}
            >
              <Gallery
                images={images}
                actions={
                  editing ? (
                    <Button onClick={() => openGallery({ target: "upload" })}>
                      <Plus aria-hidden="true" />
                      Agregar foto
                    </Button>
                  ) : undefined
                }
                renderImageActions={
                  editing
                    ? (image) => (
                        <ImageQuickActions
                          image={image}
                          onEdit={() => openGallery({ target: image.id })}
                          onDelete={() => setPendingDelete({ kind: "image", image })}
                        />
                      )
                    : undefined
                }
                emptyState={
                  <EmptyState
                    className="mt-10"
                    icon={ImageOff}
                    title="Todavía no hay fotos en la galería"
                    description="Fotos de clases, pizarras o trabajos ayudan a que la materia se sienta cercana."
                    action={
                      <Button onClick={() => openGallery({ target: "upload" })}>
                        <Plus aria-hidden="true" />
                        Agrega la primera foto
                      </Button>
                    }
                  />
                }
              />
            </EditableZone>
          </>
        ) : (
          <CourseUnavailable />
        )}
      </main>
      <EditableZone
        label="Editar pie de página"
        tone="dark"
        editing={editing && course !== null}
        selected={selectedZone === "footer"}
        onEdit={() => open({ id: "course", section: "contacto" })}
      >
        <SiteFooter courseName={courseName} course={course} links={sections} user={session} />
      </EditableZone>

      {course ? (
        <>
          <BannerEditor
            open={editor?.id === "banner"}
            course={course}
            onClose={closeEditor}
            onPreviewChange={setBannerPreview}
            onSaved={(saved) => {
              updateCourse(() => saved);
              refresh();
            }}
          />
          <CourseEditor
            open={editor?.id === "course"}
            course={course}
            section={editor?.id === "course" ? editor.section : "materia"}
            onClose={closeEditor}
            onSaved={(saved) => {
              updateCourse(() => saved);
              refresh();
            }}
          />
        </>
      ) : null}
      <GalleryEditor
        open={editor?.id === "gallery"}
        images={images}
        focus={editor?.id === "gallery" ? editor.focus : null}
        onClose={closeEditor}
        onImagesChange={updateImages}
        onRefresh={refresh}
        onDelete={(image) => setPendingDelete({ kind: "image", image })}
      >
        {dialogHost === "gallery" ? dialogs : null}
      </GalleryEditor>
      <ContentEditor
        open={editor?.id === "content"}
        units={units}
        moving={movingUnits}
        onClose={closeEditor}
        {...contentActions}
      >
        {dialogHost === "content" ? dialogs : null}
      </ContentEditor>
      {dialogHost === "page" ? dialogs : null}
    </>
  );
}
