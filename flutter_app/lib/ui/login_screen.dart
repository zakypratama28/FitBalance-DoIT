import 'package:material_ui/material_ui.dart';

import '../controller.dart';
import '../core/models.dart';
import '../core/validation.dart';
import '../theme.dart';
import 'common.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.controller});

  final AppController controller;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _nameController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  UserAccount? _account;
  bool _loaded = false;
  bool _pending = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadAccount();
  }

  Future<void> _loadAccount() async {
    final account = await widget.controller.db.getFirstAccount();
    if (!mounted) return;
    setState(() {
      _account = account;
      _loaded = true;
    });
  }

  @override
  void dispose() {
    _nameController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_pending) return;
    setState(() {
      _error = null;
      _pending = true;
    });

    String? error;
    if (_account == null) {
      final nameError = validateDisplayName(_nameController.text);
      final passwordError = validatePassword(_passwordController.text);
      if (nameError != null) {
        error = nameError;
      } else if (passwordError != null) {
        error = passwordError;
      } else if (_passwordController.text != _confirmController.text) {
        error = 'Ulangi kata sandi belum sama.';
      } else {
        error = await widget.controller.register(_nameController.text, _passwordController.text);
      }
    } else {
      if (_passwordController.text.isEmpty) {
        error = 'Kata sandi wajib diisi.';
      } else {
        error = await widget.controller.login(_passwordController.text);
      }
    }

    if (!mounted) return;
    setState(() {
      _pending = false;
      _error = error;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final creating = _account == null;

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 28, 20, 24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 430),
              child: !_loaded
                  ? const Padding(
                      padding: EdgeInsets.only(top: 80),
                      child: Center(child: CircularProgressIndicator()),
                    )
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        HeroCard(
                          child: Row(
                            children: [
                              Container(
                                width: 64,
                                height: 64,
                                decoration: BoxDecoration(
                                  color: colors.heroTrack,
                                  borderRadius: BorderRadius.circular(20),
                                ),
                                child: Icon(Icons.rice_bowl_rounded, color: colors.accent, size: 36),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text('SeimbangKu',
                                        style: context.texts.titleLarge?.copyWith(color: Colors.white)),
                                    const SizedBox(height: 4),
                                    Text(
                                      'Catat makan dan gerak, tanpa menghakimi.',
                                      style: context.texts.bodySmall?.copyWith(color: colors.heroMuted, fontSize: 13),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 24),
                        Text(
                          creating ? 'Buat akun lokal' : 'Halo lagi, ${_account!.name}',
                          style: context.texts.headlineMedium,
                        ),
                        const SizedBox(height: 8),
                        Text(
                          creating
                              ? 'Akun dan datamu tersimpan hanya di HP ini. Tidak perlu internet dan tidak ada pemulihan kata sandi.'
                              : 'Masuk untuk membuka catatanmu di HP ini.',
                          style: context.texts.bodyMedium?.copyWith(color: colors.mutedForeground),
                        ),
                        const SizedBox(height: 22),
                        if (creating) ...[
                          FieldLabel(
                            label: 'Nama',
                            child: TextField(
                              controller: _nameController,
                              textInputAction: TextInputAction.next,
                              maxLength: 80,
                              decoration: const InputDecoration(counterText: ''),
                            ),
                          ),
                          const SizedBox(height: 14),
                        ],
                        FieldLabel(
                          label: 'Kata sandi',
                          child: TextField(
                            controller: _passwordController,
                            obscureText: true,
                            textInputAction: creating ? TextInputAction.next : TextInputAction.done,
                            onSubmitted: creating ? null : (_) => _submit(),
                            decoration: const InputDecoration(hintText: 'Minimal 8 karakter'),
                          ),
                        ),
                        if (creating) ...[
                          const SizedBox(height: 14),
                          FieldLabel(
                            label: 'Ulangi kata sandi',
                            child: TextField(
                              controller: _confirmController,
                              obscureText: true,
                              textInputAction: TextInputAction.done,
                              onSubmitted: (_) => _submit(),
                            ),
                          ),
                        ],
                        if (_error != null) ...[
                          const SizedBox(height: 14),
                          ErrorBox(message: _error!),
                        ],
                        const SizedBox(height: 22),
                        FilledButton(
                          onPressed: _pending ? null : _submit,
                          child: Text(_pending ? 'Memproses...' : creating ? 'Buat akun' : 'Masuk'),
                        ),
                        const SizedBox(height: 16),
                        Text(
                          creating
                              ? 'Data akan hilang kalau aplikasi dihapus atau HP diganti. Tidak ada cadangan ke server.'
                              : 'Lupa kata sandi tidak bisa dipulihkan. Hapus data aplikasi untuk mulai dari awal.',
                          textAlign: TextAlign.center,
                          style: context.texts.bodySmall?.copyWith(color: colors.mutedForeground),
                        ),
                      ],
                    ),
            ),
          ),
        ),
      ),
    );
  }
}
