'use client';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Camera, Check, FileImage, Loader2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { trackEvent } from '@/lib/analytics';

type Step = 'profile' | 'body_scan' | 'goal' | 'training' | 'ready';
type Sex = 'female' | 'male' | 'intersex' | 'prefer_not_to_say';
type Experience = 'new_to_gym' | 'beginner' | 'intermediate';
type Goal = 'lose_fat' | 'build_muscle' | 'recomposition' | 'general_fitness';
type ProfileDraft = {
  age: string;
  sex: Sex | '';
  heightCm: string;
  currentWeightKg: string;
  experienceLevel: Experience | '';
};
type ScanField = number | null;
type ScanData = {
  scanDate: string | null;
  profile: { heightCm: ScanField; age: ScanField; sex: 'male' | 'female' | null };
  core: {
    weightKg: ScanField;
    skeletalMuscleMassKg: ScanField;
    bodyFatMassKg: ScanField;
    bodyFatPercentage: ScanField;
  };
  contextual: {
    bmi: ScanField;
    bmrKcal: ScanField;
    visceralFatLevel: ScanField;
    waistHipRatio: ScanField;
    fatFreeMassKg: ScanField;
    smiKgPerM2: ScanField;
  };
  segmentalLean: Record<string, ScanField> | null;
  vendorMetrics: Record<string, ScanField> | null;
};
type ScanSection = 'profile' | 'core' | 'contextual' | 'segmentalLean' | 'vendorMetrics';
type OnboardingResponse = {
  state: { currentStep: Step; bodyScanSkipped: boolean };
  profile: {
    age: number | null;
    sex: Sex | null;
    heightCm: number | null;
    currentWeightKg: number | null;
    experienceLevel: Experience | null;
    activityLevel: 'sedentary' | 'light' | 'moderate' | 'high' | null;
    equipmentContext: string | null;
    limitationsText: string | null;
  } | null;
  goal: { goalType: Goal; trainingDaysPerWeek: number; sessionDurationMinutes: number } | null;
  targets: { calorieTargetKcal: number | null; proteinTargetG: number | null } | null;
  scan: {
    id: string;
    status: string;
    extractionData: ScanData | null;
    errorMessage: string | null;
  } | null;
};

const steps: Step[] = ['profile', 'body_scan', 'goal', 'training', 'ready'];
const experienceLevels: Array<[Experience, string, string]> = [
  ['new_to_gym', 'New to gym', 'Less than 6 months'],
  ['beginner', 'Beginner', '6–12 months'],
  ['intermediate', 'Intermediate', '1+ year'],
];
const goals: Array<[Goal, string, string]> = [
  ['lose_fat', 'Lose fat', 'Reduce body fat while maintaining muscle.'],
  ['build_muscle', 'Build muscle', 'Prioritize muscle and strength gain.'],
  ['recomposition', 'Body recomposition', 'Build muscle while gradually reducing body fat.'],
  ['general_fitness', 'General fitness', 'Improve strength, fitness, and consistency.'],
];
const scanFields: Array<[keyof ScanData['core'], string, string]> = [
  ['weightKg', 'Weight', 'kg'],
  ['bodyFatPercentage', 'Body fat', '%'],
  ['skeletalMuscleMassKg', 'Skeletal muscle', 'kg'],
  ['bodyFatMassKg', 'Body fat mass', 'kg'],
];
const scanProfileFields: Array<[keyof Omit<ScanData['profile'], 'sex'>, string, string]> = [
  ['heightCm', 'Height', 'cm'],
  ['age', 'Age', 'years'],
];
const contextualFields: Array<[keyof ScanData['contextual'], string, string]> = [
  ['bmi', 'BMI', ''],
  ['bmrKcal', 'Estimated BMR', 'kcal'],
  ['visceralFatLevel', 'Visceral fat level', ''],
  ['waistHipRatio', 'Waist–hip ratio', ''],
  ['fatFreeMassKg', 'Fat-free mass', 'kg'],
  ['smiKgPerM2', 'SMI', 'kg/m²'],
];
const segmentalLabels: Record<string, string> = {
  leftArmKg: 'Left arm',
  rightArmKg: 'Right arm',
  trunkKg: 'Trunk',
  leftLegKg: 'Left leg',
  rightLegKg: 'Right leg',
  leftArmPercent: 'Left arm reference',
  rightArmPercent: 'Right arm reference',
  trunkPercent: 'Trunk reference',
  leftLegPercent: 'Left leg reference',
  rightLegPercent: 'Right leg reference',
};
const vendorLabels: Record<string, string> = {
  inBodyScore: 'InBody score',
  targetWeightKg: 'Target weight',
  weightControlKg: 'Weight control',
  fatControlKg: 'Fat control',
  muscleControlKg: 'Muscle control',
  recommendedCalorieIntakeKcal: 'Vendor recommended calories',
};
const emptyProfile: ProfileDraft = {
  age: '',
  sex: '',
  heightCm: '',
  currentWeightKg: '',
  experienceLevel: '',
};

function toDraft(profile: OnboardingResponse['profile']): ProfileDraft {
  if (!profile) return emptyProfile;
  return {
    age: profile.age?.toString() ?? '',
    sex: profile.sex ?? '',
    heightCm: profile.heightCm?.toString() ?? '',
    currentWeightKg: profile.currentWeightKg?.toString() ?? '',
    experienceLevel: profile.experienceLevel ?? '',
  };
}
function stepIndex(step: Step) {
  return Math.max(0, steps.indexOf(step));
}

export default function OnboardingPage() {
  const [step, setStep] = useState<Step>('profile');
  const [profile, setProfile] = useState<ProfileDraft>(emptyProfile);
  const [goal, setGoal] = useState<Goal | ''>('');
  const [trainingDays, setTrainingDays] = useState<2 | 3 | 4 | 5>(3);
  const [duration, setDuration] = useState<30 | 45 | 60 | 75>(45);
  const [activity, setActivity] = useState<'sedentary' | 'light' | 'moderate' | 'high'>('moderate');
  const [equipment, setEquipment] = useState('Standard gym');
  const [limitations, setLimitations] = useState('');
  const [scan, setScan] = useState<OnboardingResponse['scan']>(null);
  const [targets, setTargets] = useState<OnboardingResponse['targets']>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const cameraInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/onboarding')
      .then(async (response) => {
        const payload = (await response.json()) as OnboardingResponse & { error?: string };
        if (!response.ok)
          throw new Error(payload.error ?? 'We could not load your onboarding progress.');
        if (!active) return;
        setStep(payload.state.currentStep);
        setProfile(toDraft(payload.profile));
        setGoal(payload.goal?.goalType ?? '');
        setTrainingDays((payload.goal?.trainingDaysPerWeek as 2 | 3 | 4 | 5) ?? 3);
        setDuration((payload.goal?.sessionDurationMinutes as 30 | 45 | 60 | 75) ?? 45);
        setActivity(payload.profile?.activityLevel ?? 'moderate');
        setEquipment(payload.profile?.equipmentContext ?? 'Standard gym');
        setLimitations(payload.profile?.limitationsText ?? '');
        setScan(payload.scan);
        setTargets(payload.targets);
      })
      .catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : 'We could not load your progress.'),
      )
      .finally(() => setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  async function requestJson(url: string, options: RequestInit) {
    const response = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
    const payload = (await response.json()) as { error?: string };
    if (!response.ok) throw new Error(payload.error ?? 'Please try again.');
    return payload;
  }
  async function saveProfileAndContinue() {
    const age = Number(profile.age);
    const heightCm = Number(profile.heightCm);
    const currentWeightKg = Number(profile.currentWeightKg);
    if (
      !profile.age ||
      !Number.isInteger(age) ||
      age < 13 ||
      age > 120 ||
      !profile.sex ||
      !profile.heightCm ||
      !Number.isFinite(heightCm) ||
      heightCm < 80 ||
      heightCm > 300 ||
      !profile.currentWeightKg ||
      !Number.isFinite(currentWeightKg) ||
      currentWeightKg < 25 ||
      currentWeightKg > 500 ||
      !profile.experienceLevel
    ) {
      setError('Complete each profile field with a realistic value to continue.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await requestJson('/api/onboarding', {
        method: 'PATCH',
        body: JSON.stringify({
          age,
          sex: profile.sex,
          heightCm,
          currentWeightKg,
          experienceLevel: profile.experienceLevel,
        }),
      });
      setStep('body_scan');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Please check your profile details.');
    } finally {
      setBusy(false);
    }
  }
  async function skipScan() {
    setBusy(true);
    setError('');
    try {
      await requestJson('/api/onboarding/body-scan', {
        method: 'PATCH',
        body: JSON.stringify({ action: 'skip' }),
      });
      setStep('goal');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'We could not skip the scan.');
    } finally {
      setBusy(false);
    }
  }
  async function uploadScan(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const formData = new FormData();
      formData.set('file', file);
      const uploadResponse = await fetch('/api/onboarding/body-scan', {
        method: 'POST',
        body: formData,
      });
      const uploadPayload = (await uploadResponse.json()) as {
        scan?: { id: string };
        error?: string;
      };
      if (!uploadResponse.ok || !uploadPayload.scan)
        throw new Error(uploadPayload.error ?? 'We could not upload that image.');
      setScan({
        id: uploadPayload.scan.id,
        status: 'uploaded',
        extractionData: null,
        errorMessage: null,
      });
      await extractScan(uploadPayload.scan.id);
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'We could not upload that image.');
    } finally {
      setBusy(false);
    }
  }
  async function extractScan(scanId: string) {
    setScan((current) => (current ? { ...current, status: 'extracting' } : current));
    try {
      const response = await fetch(`/api/onboarding/body-scan/${scanId}/extract`, {
        method: 'POST',
      });
      const payload = (await response.json()) as { extractionData?: ScanData; error?: string };
      if (!response.ok || !payload.extractionData)
        throw new Error(payload.error ?? 'We could not read that report.');
      setScan({
        id: scanId,
        status: 'review',
        extractionData: payload.extractionData,
        errorMessage: null,
      });
    } catch (reason: unknown) {
      setScan((current) =>
        current
          ? {
              ...current,
              status: 'error',
              errorMessage:
                reason instanceof Error ? reason.message : 'The report could not be read.',
            }
          : current,
      );
      throw reason;
    }
  }
  async function confirmScan() {
    if (!scan?.id || !scan.extractionData) return;
    setBusy(true);
    setError('');
    try {
      await requestJson(`/api/onboarding/body-scan/${scan.id}/confirm`, {
        method: 'POST',
        body: JSON.stringify({ extractionData: scan.extractionData }),
      });
      setStep('goal');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Please review the extracted values.');
    } finally {
      setBusy(false);
    }
  }
  async function saveGoalAndContinue() {
    if (!goal) return;
    setBusy(true);
    setError('');
    try {
      await requestJson('/api/onboarding/goal', {
        method: 'PATCH',
        body: JSON.stringify({ goalType: goal }),
      });
      setStep('training');
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Choose a goal to continue.');
    } finally {
      setBusy(false);
    }
  }
  async function saveTrainingAndContinue() {
    setBusy(true);
    setError('');
    try {
      await requestJson('/api/onboarding/training', {
        method: 'PATCH',
        body: JSON.stringify({
          trainingDaysPerWeek: trainingDays,
          sessionDurationMinutes: duration,
          activityLevel: activity,
          equipmentContext: equipment,
          limitationsText: limitations,
        }),
      });
      trackEvent('setup_target_generated');
      setStep('ready');
    } catch (reason: unknown) {
      setError(
        reason instanceof Error ? reason.message : 'Please choose your training preferences.',
      );
    } finally {
      setBusy(false);
    }
  }
  function updateScanField(section: ScanSection, field: string, value: string) {
    setScan((current) => {
      if (!current?.extractionData) return current;
      const existing = current.extractionData[section];
      if (!existing) return current;
      const nextValue =
        section === 'profile' && field === 'sex'
          ? value || null
          : value === ''
            ? null
            : Number(value);
      return {
        ...current,
        extractionData: {
          ...current.extractionData,
          [section]: { ...existing, [field]: nextValue },
        },
      };
    });
  }
  function goBack() {
    setStep(steps[Math.max(0, stepIndex(step) - 1)]);
    setError('');
  }

  if (loading)
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">
        <Loader2 className="mr-2 animate-spin" size={20} />
        Loading your progress…
      </div>
    );
  return (
    <div className="space-y-6 py-4 sm:py-8">
      <section className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Step {stepIndex(step) + 1} of {steps.length}
        </p>
        <div className="flex gap-2" aria-label="Onboarding progress">
          {steps.map((item, index) => (
            <span
              key={item}
              className={`h-1.5 flex-1 rounded-full ${index <= stepIndex(step) ? 'bg-primary' : 'bg-secondary'}`}
            />
          ))}
        </div>
      </section>
      {error && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}
      {step === 'profile' && (
        <>
          <section>
            <h1 className="text-3xl font-bold tracking-tight text-primary">
              Let’s make this fit you
            </h1>
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              A few basics help us keep your plan realistic and easy to follow.
            </p>
          </section>
          <Card className="space-y-5 p-6">
            <Field label="Age" htmlFor="age">
              <input
                id="age"
                type="number"
                min="13"
                max="120"
                required
                value={profile.age}
                onChange={(event) => setProfile({ ...profile, age: event.target.value })}
                placeholder="Your age"
                className="form-input"
              />
            </Field>
            <Field label="Sex" htmlFor="sex">
              <select
                id="sex"
                required
                value={profile.sex}
                onChange={(event) =>
                  setProfile({ ...profile, sex: event.target.value as ProfileDraft['sex'] })
                }
                className="form-input"
              >
                <option value="">Choose an option</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="intersex">Intersex</option>
                <option value="prefer_not_to_say">Prefer not to say</option>
              </select>
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Height" htmlFor="height">
                <div className="flex gap-2">
                  <input
                    id="height"
                    type="number"
                    min="80"
                    max="300"
                    required
                    value={profile.heightCm}
                    onChange={(event) => setProfile({ ...profile, heightCm: event.target.value })}
                    placeholder="e.g. 175"
                    className="form-input"
                  />
                  <span className="unit">cm</span>
                </div>
              </Field>
              <Field label="Current weight" htmlFor="weight">
                <div className="flex gap-2">
                  <input
                    id="weight"
                    type="number"
                    min="25"
                    max="500"
                    required
                    value={profile.currentWeightKg}
                    onChange={(event) =>
                      setProfile({ ...profile, currentWeightKg: event.target.value })
                    }
                    placeholder="e.g. 73"
                    className="form-input"
                  />
                  <span className="unit">kg</span>
                </div>
              </Field>
            </div>
            <div>
              <p className="text-sm font-semibold">Training experience</p>
              <div className="mt-3 space-y-2">
                {experienceLevels.map(([value, title, subtitle]) => (
                  <ChoiceCard
                    key={value}
                    selected={profile.experienceLevel === value}
                    onClick={() => setProfile({ ...profile, experienceLevel: value })}
                    title={title}
                    subtitle={subtitle}
                  />
                ))}
              </div>
            </div>
          </Card>
          <Button size="lg" className="w-full" onClick={saveProfileAndContinue} disabled={busy}>
            <span>Continue</span>
            {busy ? <Loader2 className="animate-spin" size={19} /> : <ArrowRight size={19} />}
          </Button>
        </>
      )}
      {step === 'body_scan' && (
        <>
          <section>
            <h1 className="text-3xl font-bold tracking-tight text-primary">
              Add your body composition report
            </h1>
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              We’ll extract your measurements automatically. You’ll confirm everything before it’s
              saved.
            </p>
          </section>
          {!scan?.extractionData ? (
            <Card className="space-y-5 p-6">
              <div className="flex items-start gap-3 rounded-md bg-secondary p-4 text-sm leading-6 text-secondary-foreground">
                <FileImage className="mt-1 shrink-0" size={20} />
                <p>
                  An InBody scan is optional. You can add one later if you don’t have a report
                  today.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => {
                    cameraInput.current?.click();
                  }}
                  disabled={busy}
                >
                  <Camera size={19} /> Take photo
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => {
                    fileInput.current?.click();
                  }}
                  disabled={busy}
                >
                  <Upload size={19} /> Upload image
                </Button>
              </div>
              <input
                ref={cameraInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                onChange={uploadScan}
                className="sr-only"
              />
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={uploadScan}
                className="sr-only"
              />
              {busy && (
                <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="animate-spin" size={16} />
                  Reading your report…
                </p>
              )}
              {scan?.errorMessage && (
                <div
                  role="alert"
                  className="rounded-md bg-destructive/10 px-4 py-3 text-sm text-destructive"
                >
                  <p>{scan.errorMessage}</p>
                  <button
                    type="button"
                    className="mt-2 font-semibold underline"
                    onClick={() => void extractScan(scan.id).catch(() => undefined)}
                    disabled={busy}
                  >
                    Try reading it again
                  </button>
                </div>
              )}
              <Button variant="ghost" className="w-full" onClick={skipScan} disabled={busy}>
                Skip for now
              </Button>
            </Card>
          ) : (
            <ScanReview
              scan={scan}
              profile={profile}
              busy={busy}
              onChange={updateScanField}
              onRetry={() => void extractScan(scan.id).catch(() => undefined)}
              onConfirm={confirmScan}
            />
          )}
          <BackButton onClick={goBack} />
        </>
      )}
      {step === 'goal' && (
        <>
          <section>
            <h1 className="text-3xl font-bold tracking-tight text-primary">
              What do you want to achieve?
            </h1>
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              Choose the direction that feels right for you now. You can change it later.
            </p>
          </section>
          <div className="space-y-3">
            {goals.map(([value, title, subtitle]) => (
              <ChoiceCard
                key={value}
                selected={goal === value}
                onClick={() => setGoal(value)}
                title={title}
                subtitle={subtitle}
              />
            ))}
          </div>
          <Button
            size="lg"
            className="w-full"
            onClick={saveGoalAndContinue}
            disabled={!goal || busy}
          >
            Continue{' '}
            {busy ? <Loader2 className="animate-spin" size={19} /> : <ArrowRight size={19} />}
          </Button>
          <BackButton onClick={goBack} />
        </>
      )}
      {step === 'training' && (
        <>
          <section>
            <h1 className="text-3xl font-bold tracking-tight text-primary">
              Build a week you can keep
            </h1>
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              Choose what you can consistently maintain, not your perfect week.
            </p>
          </section>
          <Card className="space-y-6 p-6">
            <OptionGroup
              label="Days per week"
              options={[2, 3, 4, 5]}
              value={trainingDays}
              onChange={(value) => setTrainingDays(value as typeof trainingDays)}
              suffix="days"
            />
            <OptionGroup
              label="Typical session"
              options={[30, 45, 60, 75]}
              value={duration}
              onChange={(value) => setDuration(value as typeof duration)}
              suffix="min"
            />
            <Field label="Activity outside the gym" htmlFor="activity">
              <select
                id="activity"
                value={activity}
                onChange={(event) => setActivity(event.target.value as typeof activity)}
                className="form-input"
              >
                <option value="sedentary">Mostly sitting</option>
                <option value="light">Lightly active</option>
                <option value="moderate">Moderately active</option>
                <option value="high">Very active</option>
              </select>
            </Field>
            <Field label="Gym or equipment context" htmlFor="equipment">
              <input
                id="equipment"
                value={equipment}
                onChange={(event) => setEquipment(event.target.value)}
                placeholder="e.g. full-service gym"
                className="form-input"
              />
            </Field>
            <Field label="Limitations or things to work around" htmlFor="limitations">
              <textarea
                id="limitations"
                value={limitations}
                onChange={(event) => setLimitations(event.target.value)}
                placeholder="Optional — tell us what to be mindful of"
                className="form-input min-h-24 py-3"
              />
            </Field>
          </Card>
          <Button size="lg" className="w-full" onClick={saveTrainingAndContinue} disabled={busy}>
            See my plan{' '}
            {busy ? <Loader2 className="animate-spin" size={19} /> : <ArrowRight size={19} />}
          </Button>
          <BackButton onClick={goBack} />
        </>
      )}
      {step === 'ready' && (
        <>
          <section className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary text-primary">
              <Check size={28} />
            </div>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-primary">
              Your plan is ready
            </h1>
            <p className="mt-2 text-base leading-7 text-muted-foreground">
              A simple starting point built around your goal and your real schedule.
            </p>
          </section>
          <Card className="space-y-5 p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              Your plan
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Summary label="Goal" value={goals.find(([value]) => value === goal)?.[1] ?? '—'} />
              <Summary label="Training" value={`${trainingDays} days / week`} />
              <Summary label="Session" value={`${duration === 75 ? '75+' : duration} minutes`} />
              <Summary
                label="Calories"
                value={
                  targets?.calorieTargetKcal
                    ? `~${targets.calorieTargetKcal.toLocaleString()} kcal/day`
                    : '—'
                }
              />
              <Summary
                label="Protein"
                value={targets?.proteinTargetG ? `${targets.proteinTargetG} g/day` : '—'}
              />
              <Summary
                label="Body scan"
                value={scan?.extractionData ? 'Reviewed and saved' : 'You can add one later'}
              />
            </div>
            <p className="border-t border-border/70 pt-4 text-sm leading-6 text-muted-foreground">
              Calories are a starting estimate calculated from your profile, activity, and goal.
              Vendor recommendations from a body scan never become your target automatically.
            </p>
          </Card>
          <Button asChild size="lg" className="w-full">
            <Link href="/">
              <span>View my plan</span>
              <ArrowRight size={19} />
            </Link>
          </Button>
          <BackButton onClick={() => setStep('profile')} />
        </>
      )}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="text-sm font-semibold">
        {label}
      </label>
      {children}
    </div>
  );
}
function ChoiceCard({
  selected,
  onClick,
  title,
  subtitle,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex min-h-16 w-full items-center gap-3 rounded-md border px-4 text-left transition-colors ${selected ? 'border-primary bg-secondary' : 'border-border/70 bg-card hover:border-primary'}`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${selected ? 'bg-primary text-primary-foreground' : 'bg-secondary text-primary'}`}
      >
        {selected && <Check size={16} />}
      </span>
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm text-muted-foreground">{subtitle}</span>
      </span>
    </button>
  );
}
function OptionGroup({
  label,
  options,
  value,
  onChange,
  suffix,
}: {
  label: string;
  options: number[];
  value: number;
  onChange: (value: number) => void;
  suffix: string;
}) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {options.map((option) => (
          <button
            type="button"
            key={option}
            onClick={() => onChange(option)}
            className={`min-h-14 rounded-md border px-2 text-sm font-semibold ${value === option ? 'border-primary bg-secondary text-primary' : 'border-border/70 bg-card hover:border-primary'}`}
          >
            <span className="block text-base">{option === 75 ? '75+' : option}</span>
            <span className="text-xs text-muted-foreground">{option === 75 ? 'min' : suffix}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-muted p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-semibold text-primary">{value}</p>
    </div>
  );
}
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mx-auto flex min-h-12 items-center gap-2 text-sm font-semibold text-muted-foreground"
    >
      <ArrowLeft size={16} /> Back
    </button>
  );
}
function ScanReview({
  scan,
  profile,
  busy,
  onChange,
  onRetry,
  onConfirm,
}: {
  scan: NonNullable<OnboardingResponse['scan']>;
  profile: ProfileDraft;
  busy: boolean;
  onChange: (section: ScanSection, field: string, value: string) => void;
  onRetry: () => void;
  onConfirm: () => void;
}) {
  const data = scan.extractionData;
  if (!data)
    return (
      <Card className="p-6">
        No measurements were found.{' '}
        <Button className="mt-4 w-full" onClick={onRetry}>
          Try again
        </Button>
      </Card>
    );
  return (
    <Card className="space-y-6 p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Review extracted measurements
        </p>
        <h2 className="mt-2 text-xl font-semibold text-primary">Check these before saving</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Values are extracted from the report. Edit anything that doesn’t look right. Missing
          values are left blank.
        </p>
        {data.core.weightKg !== null &&
          profile.currentWeightKg !== '' &&
          Math.abs(data.core.weightKg - Number(profile.currentWeightKg)) >= 0.5 && (
            <p className="mt-3 rounded-md border border-accent/40 bg-accent/10 px-3 py-2 text-sm leading-5 text-foreground">
              Your profile says {profile.currentWeightKg} kg, while this report says{' '}
              {data.core.weightKg} kg. We’ll keep your profile value unchanged until you choose to
              update it.
            </p>
          )}
      </div>
      <div className="space-y-4">
        <p className="text-sm font-semibold">Profile values from this report</p>
        {scanProfileFields.map(([field, label, unit]) => (
          <ReviewField
            key={field}
            field={field}
            label={label}
            unit={unit}
            value={data.profile[field]}
            onChange={(value) => onChange('profile', field, value)}
          />
        ))}
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Sex</span>
          <select
            aria-label="Sex from report"
            value={data.profile.sex ?? ''}
            onChange={(event) => onChange('profile', 'sex', event.target.value)}
            className="form-input min-h-11 w-40 px-3"
          >
            <option value="">Not available</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </label>
      </div>
      <div className="space-y-4">
        <p className="text-sm font-semibold">Core measurements</p>
        {scanFields.map(([field, label, unit]) => (
          <ReviewField
            key={field}
            field={field}
            label={label}
            unit={unit}
            value={data.core[field]}
            onChange={(value) => onChange('core', field, value)}
          />
        ))}
      </div>
      <div className="space-y-4">
        <p className="text-sm font-semibold">Other report values</p>
        {contextualFields.map(([field, label, unit]) => (
          <ReviewField
            key={field}
            field={field}
            label={label}
            unit={unit}
            value={data.contextual[field]}
            onChange={(value) => onChange('contextual', field, value)}
          />
        ))}
      </div>
      {data.segmentalLean && (
        <div className="space-y-4">
          <p className="text-sm font-semibold">
            Segmental lean{' '}
            <span className="font-normal text-muted-foreground">(for future personalization)</span>
          </p>
          {Object.entries(data.segmentalLean).map(([field, value]) => (
            <ReviewField
              key={field}
              field={field}
              label={segmentalLabels[field] ?? field}
              unit={field.endsWith('Percent') ? '%' : 'kg'}
              value={value}
              onChange={(nextValue) => onChange('segmentalLean', field, nextValue)}
            />
          ))}
        </div>
      )}
      {data.vendorMetrics && (
        <div className="space-y-4">
          <p className="text-sm font-semibold">
            Vendor metrics{' '}
            <span className="font-normal text-muted-foreground">(reference only)</span>
          </p>
          {Object.entries(data.vendorMetrics).map(([field, value]) => (
            <ReviewField
              key={field}
              field={field}
              label={vendorLabels[field] ?? field}
              unit={
                field === 'recommendedCalorieIntakeKcal' ? 'kcal' : field.endsWith('Kg') ? 'kg' : ''
              }
              value={value}
              onChange={(nextValue) => onChange('vendorMetrics', field, nextValue)}
            />
          ))}
        </div>
      )}
      <p className="rounded-md bg-muted px-4 py-3 text-xs leading-5 text-muted-foreground">
        Body-composition readings can vary. Gym Companion stores the report values as inputs, not as
        a diagnosis or recommendation.
      </p>
      <Button size="lg" className="w-full" onClick={onConfirm} disabled={busy}>
        {busy ? <Loader2 className="animate-spin" size={19} /> : <Check size={19} />} Confirm
        results
      </Button>
      <Button variant="ghost" className="w-full" onClick={onRetry} disabled={busy}>
        Read report again
      </Button>
    </Card>
  );
}
function ReviewField({
  field,
  label,
  unit,
  value,
  onChange,
}: {
  field: string;
  label: string;
  unit: string;
  value: ScanField;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <input
          aria-label={label}
          name={field}
          type="number"
          step="any"
          value={value ?? ''}
          onChange={(event) => onChange(event.target.value)}
          className="form-input min-h-11 w-28 px-3 text-right"
          placeholder="—"
        />
        <span className="w-12 text-xs text-muted-foreground">{unit}</span>
      </span>
    </label>
  );
}
