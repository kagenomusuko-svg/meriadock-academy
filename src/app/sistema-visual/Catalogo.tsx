'use client';

import { useState } from 'react';
import { BookOpen, CheckCircle2, ClipboardCheck, FileText, Hash, Layers, Lock, Mail, Award } from 'lucide-react';
import {
  AccentTitle,
  Button,
  Callout,
  DataRow,
  DataSheet,
  DataTile,
  EmptyState,
  ErrorAlert,
  Eyebrow,
  Field,
  IdentityCard,
  Loading,
  OptionCard,
  PageHeading,
  RequirementCard,
  SectionCard,
  StatCard,
  StatusPill,
  TabButton,
} from '@/components/ui';

const MUESTRA = 'Texto de muestra';

/**
 * Catálogo de componentes con textos de muestra explícitos. No representa
 * ninguna cuenta, programa, sesión, calificación ni certificado.
 */
export function CatalogoSistemaVisual() {
  const [tab, setTab] = useState('a');
  return (
    <main className="marco space-y-10 py-8 lg:py-12">
      <PageHeading eyebrow="Instituto Politécnico Meriadock · Sistema visual" date="Catálogo de componentes">
        <AccentTitle>Sistema visual</AccentTitle>
        <p className="max-w-2xl text-cuerpo text-slate-600">
          Componentes comunes de la fase 02 con textos de muestra. Esta página sólo existe en entornos de revisión.
        </p>
      </PageHeading>

      <IdentityCard labelledBy="cat-identidad">
        <Eyebrow tone="dark">Antetítulo sobre identidad</Eyebrow>
        <AccentTitle as="h2" id="cat-identidad" tone="dark" className="mt-2">
          Gran tarjeta de identidad
        </AccentTitle>
        <p className="mt-4 max-w-2xl text-cuerpo text-white/85">{MUESTRA}. Degradado verde y geometría tonal propia.</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button variant="light" icon={<BookOpen size={18} />} arrow="next">
            Primario claro
          </Button>
          <Button variant="linkLight" arrow="external">
            Enlace con flecha
          </Button>
        </div>
        <div role="tablist" aria-label="Pestañas de muestra" className="mt-6 flex flex-wrap gap-3">
          <TabButton active={tab === 'a'} onClick={() => setTab('a')} icon={<Layers size={16} />}>
            Pestaña activa
          </TabButton>
          <TabButton active={tab === 'b'} onClick={() => setTab('b')} icon={<FileText size={16} />}>
            Pestaña
          </TabButton>
        </div>
        <div className="mt-6 grid gap-3 lg:grid-cols-2">
          <DataTile icon={<BookOpen size={20} />} label="Etiqueta" value="Valor de muestra" />
          <DataTile icon={<Hash size={20} />} label="Etiqueta" value="Valor de muestra" />
        </div>
      </IdentityCard>

      <section aria-labelledby="cat-indicadores" className="space-y-4">
        <AccentTitle as="h2" size="section" id="cat-indicadores" accent={false}>
          Indicadores
        </AccentTitle>
        <div className="reticula grid grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<BookOpen size={18} />} tint="verde" value="—" label="Indicador" detail="Fuente del dato" />
          <StatCard icon={<Layers size={18} />} tint="gris" value="—" label="Indicador" detail="Fuente del dato" />
          <StatCard icon={<ClipboardCheck size={18} />} tint="verdeGris" value="—" label="Indicador" detail="Fuente del dato" />
          <StatCard icon={<Award size={18} />} tint="plata" value="—" label="Indicador" detail="Fuente del dato" />
        </div>
      </section>

      <DataSheet id="cat-ficha" eyebrow="Ficha" title="Pares etiqueta y valor" action={<Button variant="outline">Botón delineado</Button>}>
        <DataRow label="Etiqueta" value={MUESTRA} />
        <DataRow label="Etiqueta" value={MUESTRA} />
        <DataRow label="Etiqueta" value={MUESTRA} />
        <DataRow label="Etiqueta" value={MUESTRA} />
      </DataSheet>

      <SectionCard labelledBy="cat-requisitos">
        <Eyebrow>Antetítulo</Eyebrow>
        <AccentTitle as="h2" size="section" id="cat-requisitos" accent={false} className="mt-1">
          Tarjetas de requisito y estados
        </AccentTitle>
        <div className="reticula mt-6 grid lg:grid-cols-2">
          <RequirementCard icon={<Layers size={26} />} eyebrow="Requisito" title="Estado operativo" description={MUESTRA} />
          <RequirementCard
            icon={<CheckCircle2 size={26} />}
            eyebrow="Requisito"
            title="Logro alcanzado"
            description={MUESTRA}
            achieved
          />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <StatusPill>Estado neutro</StatusPill>
          <StatusPill tone="achievement">Logro</StatusPill>
        </div>
        <div className="mt-6">
          <EmptyState dashed title="Estado vacío" description={MUESTRA} />
        </div>
      </SectionCard>

      <SectionCard labelledBy="cat-formularios">
        <AccentTitle as="h2" size="section" id="cat-formularios" accent={false}>
          Formularios
        </AccentTitle>
        <form className="mt-6 max-w-formulario space-y-5" onSubmit={(event) => event.preventDefault()}>
          <Field label="Correo electrónico" type="email" icon={<Mail size={18} />} placeholder="nombre@dominio" autoComplete="off" />
          <Field label="Contraseña" type="password" icon={<Lock size={18} />} hint="Texto de ayuda" autoComplete="off" />
          <fieldset className="space-y-3">
            <legend className="mb-2 text-campo font-semibold text-verde-900">Opción seleccionable</legend>
            <OptionCard type="radio" name="opcion" label="Opción A" description={MUESTRA} defaultChecked />
            <OptionCard type="radio" name="opcion" label="Opción B" description={MUESTRA} />
          </fieldset>
          <Button type="submit" fullWidth arrow="next">
            Botón primario
          </Button>
        </form>
      </SectionCard>

      <section aria-label="Avisos" className="space-y-4">
        <Callout eyebrow="Aviso destacado">{MUESTRA}.</Callout>
        <ErrorAlert message="Mensaje de error de muestra." />
      </section>

      <section aria-label="Estado de carga" className="rounded-tarjeta border border-slate-200 bg-white">
        <Loading />
      </section>
    </main>
  );
}
