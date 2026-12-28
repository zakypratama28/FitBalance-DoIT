import 'package:material_ui/material_ui.dart';

import '../controller.dart';
import '../core/engine.dart';
import '../core/models.dart';
import '../core/safety.dart';
import '../theme.dart';
import 'common.dart';
import 'profile_form.dart';

enum _Step { goal, screening, data, target, blocked }

class OnboardingScreen extends StatefulWidget {
  const OnboardingScreen({super.key, required this.controller});

  final AppController controller;

  @override
  State<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends State<OnboardingScreen> {
  _Step _step = _Step.goal;
  Goal _goal = Goal.lose;

  bool _pregnant = false;
  bool _medical = false;
  bool _none = false;
  List<bool> _scoff = List.filled(kScoffQuestionCount, false);
  bool _consent = false;
  String? _screeningError;

  SafetyResult? _safety;
  Plan? _plan;

  int get _userId => widget.controller.account!.id;

  void _chooseNone(bool? checked) {
    setState(() {
      _none = checked ?? false;
      if (_none) {
        _pregnant = false;
        _medical = false;
        _scoff = List.filled(kScoffQuestionCount, false);
      }
    });
  }

  void _toggleScoff(int index, bool? checked) {
    setState(() {
      _none = false;
      _scoff = List.generate(kScoffQuestionCount, (i) => i == index ? (checked ?? false) : _scoff[i]);
    });
  }

  void _continueScreening() {
    if (!_consent) {
      setState(() => _screeningError = 'Centang persetujuan dulu supaya kami boleh memproses datamu.');
      return;
    }
    setState(() {
      _screeningError = null;
      _step = _Step.data;
    });
  }

  Future<String?> _saveOnboarding(ProfileDraft draft) async {
    final age = calculateAge(draft.birthDate);
    final bmi = calcBmi(draft.weightKg, draft.heightCm);
    final safety = evaluateScreening(
      ScreeningInput(
        age: age,
        bmi: bmi,
        pregnantOrBreastfeeding: _pregnant,
        medicalCondition: _medical,
        scoffAnswers: List.of(_scoff),
      ),
    );

    if (safety.status == SafetyStatus.blocked) {
      setState(() {
        _safety = safety;
        _step = _Step.blocked;
      });
      return null;
    }

    final profile = Profile(
      userId: _userId,
      birthDate: draft.birthDate,
      timezone: detectTimeZoneName(),
      sex: draft.sex,
      heightCm: draft.heightCm,
      weightKg: draft.weightKg,
      activityLevel: draft.activityLevel,
      goal: _goal,
      targetWeightKg: draft.targetWeightKg,
      updatedAt: DateTime.now().toUtc().toIso8601String(),
    );

    try {
      await widget.controller.db.completeOnboarding(
        userId: _userId,
        profile: profile,
        screening: safety,
        consent: _consent,
      );
    } catch (_) {
      return 'Data belum bisa disimpan. Coba lagi, ya.';
    }

    if (!mounted) return null;
    setState(() {
      _safety = safety;
      _plan = buildPlan(profile, safety.status);
      _step = _Step.target;
    });
    return null;
  }

  Widget _stepHeader(int step, String title, String subtitle) => Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          StepProgress(step: step),
          const SizedBox(height: 18),
          Text(title, style: context.texts.headlineMedium),
          const SizedBox(height: 8),
          Text(subtitle, style: context.texts.bodyMedium?.copyWith(color: context.colors.mutedForeground)),
        ],
      );

  Widget _checkRow(String label, bool value, ValueChanged<bool?> onChanged, {bool divider = false}) {
    final colors = context.colors;
    return InkWell(
      onTap: () => onChanged(!value),
      child: Container(
        constraints: const BoxConstraints(minHeight: 56),
        padding: const EdgeInsets.symmetric(vertical: 4),
        decoration: BoxDecoration(
          border: divider ? Border(bottom: BorderSide(color: colors.border)) : null,
        ),
        child: Row(
          children: [
            Checkbox(value: value, onChanged: onChanged),
            Expanded(child: Text(label, style: context.texts.bodyMedium?.copyWith(fontWeight: FontWeight.w600))),
          ],
        ),
      ),
    );
  }

  Widget _buildGoal() {
    final colors = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StepProgress(step: 1),
        const SizedBox(height: 18),
        HeroCard(
          padding: const EdgeInsets.all(20),
          child: SizedBox(
            height: 140,
            child: Center(child: Icon(Icons.restaurant_rounded, color: colors.accent, size: 84)),
          ),
        ),
        const SizedBox(height: 20),
        Text('Apa tujuanmu sekarang?', style: context.texts.headlineMedium),
        const SizedBox(height: 8),
        Text('Bisa diganti kapan saja. Kami pakai ini hanya untuk menghitung saranmu.',
            style: context.texts.bodyMedium?.copyWith(color: colors.mutedForeground)),
        const SizedBox(height: 16),
        for (final goal in Goal.values) ...[
          ChoiceCard(
            title: goal.label,
            description: goal.description,
            selected: _goal == goal,
            onTap: () => setState(() => _goal = goal),
          ),
          const SizedBox(height: 10),
        ],
        const SizedBox(height: 14),
        FilledButton(
          onPressed: () => setState(() => _step = _Step.screening),
          child: const Text('Lanjut'),
        ),
      ],
    );
  }

  Widget _buildScreening() {
    final colors = context.colors;
    final fixturesAllowed = scoffFixtureAllowed;

    if (!kScoffValidated && !fixturesAllowed) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _stepHeader(2, 'Cek aman dulu, ya', 'Ada yang cocok denganmu? Jawabanmu menentukan saran yang aman.'),
          const SizedBox(height: 16),
          const SafetyNotice(
            child:
                'Teks skrining SCOFF berbahasa Indonesia yang tervalidasi belum tersedia. Onboarding untuk versi rilis ditunda sampai teks tersedia dan ditinjau.',
          ),
          const SizedBox(height: 20),
          TextButton(onPressed: () => setState(() => _step = _Step.goal), child: const Text('Kembali')),
        ],
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _stepHeader(2, 'Cek aman dulu, ya', 'Ada yang cocok denganmu? Jawabanmu menentukan saran yang aman.'),
        const SizedBox(height: 14),
        const SafetyNotice(child: 'Jawab dengan jujur. Ini penyaring awal, bukan diagnosis.'),
        if (!kScoffValidated) ...[
          const SizedBox(height: 10),
          const SafetyNotice(
            tone: 'info',
            child: 'Mode uji: lima pertanyaan di bawah adalah fixture pengembangan, bukan teks SCOFF tervalidasi.',
          ),
        ],
        const SizedBox(height: 12),
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
          child: Column(
            children: [
              _checkRow('Sedang hamil atau menyusui', _pregnant, (value) {
                setState(() {
                  _none = false;
                  _pregnant = value ?? false;
                });
              }, divider: true),
              _checkRow('Punya kondisi medis soal makanan', _medical, (value) {
                setState(() {
                  _none = false;
                  _medical = value ?? false;
                });
              }, divider: true),
              _checkRow('Tidak ada yang cocok', _none, _chooseNone),
            ],
          ),
        ),
        const SizedBox(height: 12),
        AppCard(
          padding: const EdgeInsets.fromLTRB(8, 12, 8, 2),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 8),
                child: Text('Pertanyaan skrining makan',
                    style: context.texts.bodySmall?.copyWith(fontWeight: FontWeight.w700, color: colors.mutedForeground)),
              ),
              const SizedBox(height: 4),
              for (var i = 0; i < scoffQuestionFixtures.length; i++)
                _checkRow(scoffQuestionFixtures[i], _scoff[i], (value) => _toggleScoff(i, value), divider: i < 4),
            ],
          ),
        ),
        const SizedBox(height: 12),
        const SafetyNotice(
          child: 'Kalau ada yang cocok, kami tidak memberi target defisit. Kamu akan diarahkan ke tenaga kesehatan.',
        ),
        const SizedBox(height: 12),
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
          child: _checkRow(
            'Saya setuju data kesehatan saya diproses untuk menghitung saran. Bisa dicabut kapan saja di Profil.',
            _consent,
            (value) => setState(() => _consent = value ?? false),
          ),
        ),
        if (_screeningError != null) ...[
          const SizedBox(height: 12),
          ErrorBox(message: _screeningError!),
        ],
        const SizedBox(height: 18),
        FilledButton(onPressed: _continueScreening, child: const Text('Lanjut')),
        const SizedBox(height: 6),
        TextButton(onPressed: () => setState(() => _step = _Step.goal), child: const Text('Kembali')),
      ],
    );
  }

  Widget _buildData() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _stepHeader(
          3,
          'Kenalan dulu, yuk',
          'Dipakai untuk menghitung kebutuhan energimu. Tujuan: ${_goal.label.toLowerCase()}.',
        ),
        const SizedBox(height: 18),
        ProfileForm(
          goal: _goal,
          submitLabel: 'Hitung targetku',
          onSubmit: _saveOnboarding,
        ),
        const SizedBox(height: 6),
        TextButton(onPressed: () => setState(() => _step = _Step.screening), child: const Text('Kembali')),
      ],
    );
  }

  Widget _buildBlocked() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StepProgress(step: 3),
        const SizedBox(height: 18),
        Text('Kita belum bisa memberi target', style: context.texts.headlineMedium),
        const SizedBox(height: 14),
        const SafetyNotice(
          child:
              'SeimbangKu untuk dewasa 18 tahun ke atas. Untuk usia di bawah 18, pola makan sebaiknya dibahas dengan orang tua dan tenaga kesehatan.',
        ),
        const SizedBox(height: 14),
        Text('Tidak ada data tubuh yang kami simpan.',
            style: context.texts.bodyMedium?.copyWith(color: context.colors.mutedForeground)),
        const SizedBox(height: 24),
        OutlinedButton(
          onPressed: () => widget.controller.logout(),
          child: const Text('Keluar ke halaman masuk'),
        ),
      ],
    );
  }

  Widget _buildTarget() {
    final colors = context.colors;
    final plan = _plan;
    final status = _safety?.status;

    if (plan == null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          StepProgress(step: 4),
          const SizedBox(height: 18),
          Text('Kamu tidak sendirian', style: context.texts.headlineMedium),
          const SizedBox(height: 14),
          const SafetyNotice(
            child:
                'Kami menyembunyikan target dan sisa kalori. Kalau pola makan terasa sulit, bicara dengan tenaga kesehatan atau orang yang kamu percaya.',
          ),
          const SizedBox(height: 14),
          Text('Fokus ke pola makan dan perasaan kenyang dulu. Angka bisa dinyalakan lagi nanti lewat Profil.',
              style: context.texts.bodyMedium?.copyWith(color: colors.mutedForeground)),
          const SizedBox(height: 28),
          FilledButton(
            onPressed: widget.controller.completeOnboarding,
            child: const Text('Lanjut'),
          ),
        ],
      );
    }

    Widget row(String label, String value, {bool divider = true}) => Container(
          constraints: const BoxConstraints(minHeight: 52),
          decoration: BoxDecoration(
            border: divider ? Border(bottom: BorderSide(color: colors.border)) : null,
          ),
          child: Row(
            children: [
              Expanded(child: Text(label, style: context.texts.bodyMedium)),
              Text(value, style: context.texts.bodyMedium?.copyWith(fontWeight: FontWeight.w800)),
            ],
          ),
        );

    Widget macroTile(String value, String label) => Expanded(
          child: AppCard(
            padding: const EdgeInsets.all(12),
            radius: 18,
            child: Column(
              children: [
                Text(value, style: context.texts.titleLarge?.copyWith(fontSize: 20)),
                const SizedBox(height: 2),
                Text(label, style: context.texts.bodySmall?.copyWith(color: colors.mutedForeground)),
              ],
            ),
          ),
        );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        StepProgress(step: 4),
        const SizedBox(height: 18),
        Text('Ini perkiraan targetmu', style: context.texts.headlineMedium),
        const SizedBox(height: 14),
        HeroCard(
          child: Column(
            children: [
              Text(
                formatKcal(plan.targetKcal),
                style: context.texts.displayLarge?.copyWith(color: colors.accent, fontSize: 60),
              ),
              const SizedBox(height: 6),
              Text(
                plan.targetMode == TargetMode.deficit ? 'kkal per hari' : 'kkal untuk jaga berat badan',
                style: context.texts.bodyMedium?.copyWith(color: colors.heroMuted, fontSize: 13),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        AppCard(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Column(
            children: [
              row('Energi saat istirahat (BMR)', formatKcal(plan.bmr)),
              row('Dengan aktivitas', formatKcal(plan.tdee)),
              row(
                plan.targetMode == TargetMode.deficit ? 'Defisit harian' : 'Mode jaga',
                plan.targetMode == TargetMode.deficit ? '−${formatKcal(plan.deficitKcal)}' : 'Tanpa defisit',
                divider: false,
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            macroTile('${plan.macros.proteinG.round()} g', 'Protein'),
            const SizedBox(width: 10),
            macroTile('${plan.macros.carbG.round()} g', 'Karbo'),
            const SizedBox(width: 10),
            macroTile('${plan.macros.fatG.round()} g', 'Lemak'),
          ],
        ),
        if (status == SafetyStatus.noDeficit) ...[
          const SizedBox(height: 12),
          const SafetyNotice(
            child:
                'Kami tidak memberi target defisit untuk kondisimu. Fokus ke pola makan seimbang, dan konsultasikan dengan tenaga kesehatan atau ahli gizi bila perlu.',
          ),
        ],
        if (plan.limitedByNormalBmi) ...[
          const SizedBox(height: 12),
          const SafetyNotice(tone: 'info', child: 'IMT-mu sudah normal, jadi kami hanya memakai defisit santai.'),
        ],
        if (plan.limitedByFloor) ...[
          const SizedBox(height: 12),
          const SafetyNotice(tone: 'info', child: 'Target mengikuti batas aman minimum, bukan defisit penuh.'),
        ],
        const SizedBox(height: 14),
        Text(
          'Ini estimasi, bukan resep medis. Kita sesuaikan lagi setelah 2 sampai 4 minggu dari tren berat badanmu.',
          style: context.texts.bodySmall?.copyWith(color: colors.mutedForeground, fontSize: 13),
        ),
        const SizedBox(height: 24),
        FilledButton(onPressed: widget.controller.completeOnboarding, child: const Text('Lanjut')),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      child: Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 28),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 430),
                child: switch (_step) {
                  _Step.goal => _buildGoal(),
                  _Step.screening => _buildScreening(),
                  _Step.data => _buildData(),
                  _Step.target => _buildTarget(),
                  _Step.blocked => _buildBlocked(),
                },
              ),
            ),
          ),
        ),
      ),
    );
  }
}
